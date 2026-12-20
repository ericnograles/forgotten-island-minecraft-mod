"""Build versioned data and resource packs from the canonical 1.20.1 inputs."""
import json
from pathlib import Path
import re
import struct
import sys
import zlib

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "src/main/resources"
SPECIES = ROOT / "src/main/java/com/forgottenisland/entity/Species.java"
ASSETS = "assets/forgottenisland"
DATA = "data/forgottenisland"


def encode(value):
    return (json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n").encode()


def dimension(data):
    # A fixed sky now uses constant environment attributes instead of fixed_time.
    time = data.pop("fixed_time")
    for obsolete in ("ultrawarm", "natural", "effects", "piglin_safe"):
        data.pop(obsolete)
    data["has_ender_dragon_fight"] = False
    data["has_fixed_time"] = True
    data["default_clock"] = "minecraft:overworld"
    if data.pop("bed_works"):
        raise ValueError("Unexpected bed rule in island dimension")
    bed = {"can_sleep": "never", "can_set_spawn": "never"}
    night = time == 18000
    data["attributes"] = {
        "minecraft:gameplay/bed_rule": bed,
        "minecraft:gameplay/straw_bed_rule": bed,
        "minecraft:gameplay/can_start_raid": data.pop("has_raids"),
        "minecraft:gameplay/respawn_anchor_works": data.pop("respawn_anchor_works"),
        "minecraft:visual/has_sky_occluder": data["has_skylight"],
        "minecraft:visual/sun_angle": 180 if night else 99,
        "minecraft:visual/moon_angle": 0 if night else 279,
        "minecraft:visual/star_brightness": 1.0 if night else 0.25,
        "minecraft:visual/sky_light_factor": 0.25 if night else 0.65,
    }
    return data


def biome(data):
    effects = {key: f"#{color:06x}" for key, color in data["effects"].items()}
    data["attributes"] = {"minecraft:visual/" + k: effects.pop(k) for k in ("fog_color", "sky_color", "water_fog_color")}
    data["effects"] = effects
    for empty in ("spawners", "spawn_costs", "carvers"):
        if data.pop(empty):
            raise ValueError(f"Need a migration for nonempty biome {empty}")
    data["carvers"] = []
    return data


def advancement(data):
    for entry in data["criteria"].values():
        if entry["trigger"] == "minecraft:recipe_unlocked":
            conditions = entry["conditions"]
            conditions["recipes"] = conditions.pop("recipe")
    return data


def recipe(data):
    data["result"]["id"] = data["result"].pop("item")
    def ingredient(value):
        if set(value) == {"item"}:
            return value["item"]
        if set(value) == {"tag"}:
            return "#" + value["tag"]
        raise ValueError(f"Unknown ingredient {value}")
    if "key" in data:
        data["key"] = {k: ingredient(v) for k, v in data["key"].items()}
    else:
        data["ingredients"] = [ingredient(v) for v in data["ingredients"]]
    return data


# The generic two-colour egg model was removed. Draw a small star on a shaded shell
# using each species' existing primary and accent colours, with no image library.
SHELL = (
    "................", "......####......", ".....#+++=#.....", "....#++o+==#....",
    "....#+o+===#....", "...#++==*===#...", "...#+===*===#...", "..#++==***===#..",
    "..#+=*******=#..", "..#====***===#..", "..#=====*===-#..", "..#-====*==--#..",
    "...#-=====--#...", "....#------#....", ".....######.....", "................",
)


def egg(primary, accent):
    def rgba(rgb, factor=1):
        return bytes([min(255, round(factor * ((rgb >> shift) & 255))) for shift in (16, 8, 0)] + [255])
    colors = {".": bytes(4), "#": rgba(primary, .4), "-": rgba(primary, .68), "=": rgba(primary),
              "+": rgba(primary, 1.4), "o": rgba(0xfff5e4), "*": rgba(accent)}
    def chunk(tag, payload):
        return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", zlib.crc32(tag + payload))
    raw = b"".join(b"\0" + b"".join(colors[pixel] for pixel in line) for line in SHELL)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 16, 16, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw, 0)) + chunk(b"IEND", b""))


def modern_resources(row):
    colors = {key: (int(a, 16), int(b, 16)) for key, a, b in re.findall(
        r'^    [A-Z]+\("([a-z_]+)",.*?(0x[\da-f]+), (0x[\da-f]+),', SPECIES.read_text(), re.M)}
    for source in sorted(SOURCE.rglob("*")):
        if not source.is_file():
            continue
        name = source.relative_to(SOURCE).as_posix()
        if not name.startswith(("data/", "assets/")) and name != "pack.mcmeta":
            continue
        value = source.read_bytes()
        if name == "pack.mcmeta":
            pack = json.loads(value)["pack"]
            pack.pop("pack_format")
            pack.update(min_format=[row["pack"], 0], max_format=[row["dataPack"], 0])
            value = encode({"pack": pack})
        elif name.startswith("data/"):
            name = resource_path(name, True)
            for prefix, convert in (("dimension_type", dimension), ("worldgen/biome", biome), ("recipe", recipe), ("advancement", advancement)):
                if name.startswith(f"{DATA}/{prefix}/"):
                    value = encode(convert(json.loads(value)))
        elif name.startswith(f"{ASSETS}/models/item/"):
            item = source.stem
            if json.loads(value).get("parent") == "minecraft:item/template_spawn_egg":
                yield f"{ASSETS}/textures/item/{item}.png", egg(*colors[item.removesuffix("_spawn_egg")])
                value = encode({"parent": "minecraft:item/generated", "textures": {"layer0": f"forgottenisland:item/{item}"}})
            yield f"{ASSETS}/items/{item}.json", encode({"model": {"type": "minecraft:model", "model": f"forgottenisland:item/{item}"}})
        elif name.startswith(f"{ASSETS}/lang/"):
            lang = json.loads(value)
            lang["key.category.forgottenisland.controls"] = lang["key.categories.forgottenisland"]
            value = encode(lang)
        yield name, value

    layers = {}
    for layer, number in (("humanoid", 1), ("humanoid_leggings", 2)):
        layers[layer] = [{"texture": "forgottenisland:crystal"}]
        yield f"{ASSETS}/textures/entity/equipment/{layer}/crystal.png", (SOURCE / ASSETS / f"textures/models/armor/crystal_layer_{number}.png").read_bytes()
    yield f"{ASSETS}/equipment/crystal.json", encode({"layers": layers})
    yield f"{DATA}/tags/item/repairs_crystal.json", encode({"values": ["forgottenisland:prismatic_crystal"]})
    tags = {"swords": ["crystal_sword", "sapphire_soul_sword", "phoenix_sword"],
            "head_armor": ["crystal_helmet"], "chest_armor": ["crystal_chestplate"],
            "leg_armor": ["crystal_leggings"], "foot_armor": ["crystal_boots"],
            "enchantable/durability": ["manang_wings"]}
    for tag, items in tags.items():
        yield f"data/minecraft/tags/item/{tag}.json", encode({"values": ["forgottenisland:" + item for item in items]})


def resource_path(name, neo):
    if not neo or not name.startswith("data/"):
        return name
    for old, new in (("structures", "structure"), ("loot_tables", "loot_table"),
                     ("advancements", "advancement"), ("tags/blocks", "tags/block"),
                     ("forgottenisland/recipes", "forgottenisland/recipe")):
        name = name.replace(f"/{old}/", f"/{new}/")
    return name


def resources(row):
    if row["minecraft"] == "26.4.1":
        yield from modern_resources(row)
        return
    neo = row["loader"] == "neoforge"
    for source in sorted(SOURCE.rglob("*")):
        name = source.relative_to(SOURCE).as_posix()
        if not source.is_file() or not (name.startswith(("assets/", "data/")) or name == "pack.mcmeta"):
            continue
        data = source.read_bytes()
        if neo and name == "pack.mcmeta":
            pack = json.loads(data)
            pack["pack"]["pack_format"] = row["pack"]
            data = encode(pack)
        elif neo and name.startswith(DATA + "/recipes/"):
            value = json.loads(data)
            value["result"]["id"] = value["result"].pop("item")
            data = encode(value)
        yield resource_path(name, neo), data


def expected_resources(row):
    yield from resources(row)
    if row["loader"] == "neoforge":
        base = ROOT / "neoforge/src/main/resources"
        for source in sorted((base / "data").rglob("*")):
            if source.is_file():
                yield source.relative_to(base).as_posix(), source.read_bytes()


if __name__ == "__main__":
    target = next(row for row in json.loads((ROOT / "targets.json").read_text())["targets"] if row["id"] == sys.argv[1])
    for relative, contents in resources(target):
        path = Path(sys.argv[2]) / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(contents)
