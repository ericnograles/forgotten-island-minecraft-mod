import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { MinecraftBlockTypes, MinecraftBiomeTypes, MinecraftItemTypes } from "@minecraft/vanilla-data";
import { routes, frame, recipes } from "../build/campaign/behavior_pack/scripts/layout.js";
import {
    pos,
    add,
    cells,
    compact,
    market,
    summit,
    coast,
    dock,
    hills,
    moon,
    gut,
    harbor,
    ns,
    home,
    column,
    tile,
    interior,
    crystals,
    path,
} from "../build/campaign/behavior_pack/scripts/terrain.js";
import {
    fight,
    tick,
    hit,
    move,
    beat,
    period,
    exposed,
    shielded,
    zones,
    intersects,
    jaw,
    prizes,
    breakCrystal,
    basin,
    inside,
    dais,
} from "../build/campaign/behavior_pack/scripts/encounter.js";

const folder = "build/campaign/";
const read = (path) => JSON.parse(readFileSync(folder + path));
const bp = "behavior_pack/",
    rp = "resource_pack/";
const blocks = new Set(Object.values(MinecraftBlockTypes));
const items = new Set(Object.values(MinecraftItemTypes));
const custom = (dir) => readdirSync(folder + bp + dir).map((name) => ns + name.split(".")[0]);
for (const k of custom("blocks")) {
    blocks.add(k);
    items.add(k);
}
for (const k of custom("items")) items.add(k);

test("Adventure upgrades the two packs together and pins stable dependencies", () => {
    const m = read(bp + "manifest.json"),
        r = read(rp + "manifest.json"),
        deps = JSON.parse(readFileSync("package.json")).devDependencies;
    assert.deepEqual(m.header.min_engine_version, [1, 26, 70]);
    assert.deepEqual(m.header.version, [0, 7, 1]);
    assert.equal(m.header.uuid, JSON.parse(readFileSync("build/behavior_pack/manifest.json")).header.uuid);
    for (const [a, b] of [
        [m, r],
        [r, m],
    ]) {
        assert.deepEqual(a.dependencies[0], { uuid: b.header.uuid, version: b.header.version });
        for (const mod of a.modules) assert.deepEqual(mod.version, a.header.version);
    }
    assert.deepEqual(
        m.dependencies.slice(1),
        ["@minecraft/server", "@minecraft/server-ui"].map((module_name) => ({
            module_name,
            version: deps[module_name],
        })),
    );
    assert.match(readFileSync(folder + bp + "scripts/main.js", "utf8"), /import ".\/adventure.js"/);
    assert.ok(!readdirSync(folder + bp + "scripts").includes("qa.js"));
});
test("exactly four real dimensions with valid default biomes", () => {
    const ids = readdirSync(folder + bp + "dimensions").map((file) => {
        const d = read(bp + "dimensions/" + file)["minecraft:dimension"];
        assert.equal(d.components["minecraft:generation"].generator_type, "void");
        assert.ok(Object.values(MinecraftBiomeTypes).includes(d.components["minecraft:default_biome"].biome));
        return d.description.identifier;
    });
    assert.deepEqual(new Set(ids), new Set([harbor, hills, gut, moon]));
});
test("all translated Java recipes and 13 charms have obtainable ingredients and results", () => {
    assert.equal(recipes.length, 14);
    const files = readdirSync(folder + bp + "recipes");
    assert.equal(files.length, 27);
    for (const file of files) {
        const obj = read(bp + "recipes/" + file);
        const r = obj["minecraft:recipe_shaped"] ?? obj["minecraft:recipe_shapeless"];
        for (const input of [...(r.ingredients ?? Object.values(r.key)), ...r.unlock, r.result])
            assert.ok(items.has(input.item), file + " " + input.item);
    }
});
test("each entity has a matching client definition, mesh and textures", () => {
    for (const file of readdirSync(folder + bp + "entities")) {
        const key = file.split(".")[0];
        const c = read(rp + "entity/" + key + ".entity.json")["minecraft:client_entity"].description;
        assert.equal(c.identifier, ns + key);
        for (const path of Object.values(c.textures)) assert.ok(readFileSync(folder + rp + path + ".png").length);
        const geo = c.geometry.default.split(".").pop();
        const mesh = read(rp + "models/entity/" + geo + ".geo.json")["minecraft:geometry"][0];
        assert.equal(mesh.description.identifier, c.geometry.default);
    }
});
test("trails remain walkable through the cave entrance and both arena approaches", () => {
    for (const route of routes)
        for (let i = 1; i < route.length; i++) {
            const [a, b] = route[i - 1],
                [c, d] = route[i],
                length = Math.ceil(Math.hypot(c - a, d - b));
            let last;
            for (let n = 0; n <= length; n++) {
                const x = Math.round(a + ((c - a) * n) / length),
                    z = Math.round(b + ((d - b) * n) / length);
                const col = column(hills, x, z),
                    y = col.floor || col.top;
                assert.ok(path(x, z).distance < 1);
                assert.ok(last === undefined || Math.abs(y - last) <= 1, [x, z, y, last].join(","));
                assert.ok(y > 62);
                last = y;
            }
        }
    assert.ok(column(hills, 820, -110).top <= 53);
    for (const [id, p] of [
        [harbor, dock],
        [hills, market],
        [hills, coast],
        [hills, summit],
        [hills, dais(fight("b", hills, coast, true, 1))],
    ]) {
        assert.equal(column(id, p.x, p.z).top, p.y - 1);
    }
});
test("tile writes stay in their chunk and reference registered blocks", () => {
    for (const [id, point] of [
        [harbor, dock],
        [harbor, pos(4, 65, 2)],
        [hills, market],
        [hills, coast],
        [hills, summit],
        [hills, pos(475, 67, 190)],
        [hills, pos(400, 65, 35)],
        [hills, pos(795, 70, -80)],
        [moon, pos(0, 65, 54)],
    ]) {
        const x = point.x & ~15,
            z = point.z & ~15;
        let writes = 0;
        tile(id, x, z, (a, b, key) => {
            assert.ok(blocks.has(key), key);
            assert.ok(x <= a.x && a.x <= b.x && b.x < x + 16 && z <= a.z && a.z <= b.z && b.z < z + 16);
            assert.ok(a.y >= -64 && b.y < 320);
            writes++;
        });
        assert.ok(writes > 5);
    }
    assert.throws(() => tile(home, 0, 0, () => {}));
    assert.equal(cells(compact, dock, "#").length, 25);
    assert.equal(cells(frame, dock, "#C").length, 28);
});
test("independent lunar basins have flat floors and raised rims", () => {
    for (const x of [-256, 0, 256, 512]) {
        assert.equal(column(moon, x, 8).top, 64);
        assert.ok(column(moon, x, 54).top >= 75);
    }
    assert.deepEqual(basin([19, 256, 768]), pos(512, 65, 0));
});
function start(serpent = true, dim = hills, people = ["a"], direct = false) {
    const f = fight("test", dim, serpent ? coast : summit, serpent, 1, false, direct);
    tick(f, people, [], true);
    return f;
}
function advance(f, t, people = ["a"], targets = [add(f.center, 0, 0, 8)]) {
    while (t--) tick(f, people, targets, true);
}
test("entrance, group scaling, late visitors, creative waiting and occupied-server reset", () => {
    const f = start(true, hills, ["a", "b", "c", "d"]);
    assert.equal(f.hp, 800);
    assert.equal(hit(f, 100), false);
    advance(f, 240, ["e"], []);
    assert.equal(f.stage, "combat");
    assert.ok(f.members.includes("e"));
    advance(f, 50, ["e"], []);
    assert.equal(f.tick, 0);
    tick(f, [], [], false);
    advance(f, 199, [], []);
    assert.equal(f.stage, "combat");
    tick(f, [], [], true);
    assert.equal(f.stage, "ready");
    tick(f, ["r"], [], true);
    assert.equal(f.attempt, 2);
    assert.equal(f.hp, 400);
    assert.ok(inside(f, add(coast, 0, 0, 37)) && !inside(f, add(coast, 0, 0, 38)));
});
test("Manang separates at half health, speeds up and reserves one pair of wings", () => {
    const f = start(false);
    advance(f, 120);
    assert.equal(period(f), 180);
    f.hp = 110;
    hit(f, 2);
    assert.equal(f.phase, 2);
    assert.equal(period(f), 155);
    assert.deepEqual(
        [0, 155, 310].map((t) => move({ ...f, tick: t })),
        ["Shadow Dive", "Shriek", "Wing Cut"],
    );
    f.hp = 1;
    hit(f, 8);
    advance(f, 109, ["late"]);
    assert.deepEqual(prizes(f, "a"), []);
    advance(f, 1);
    assert.deepEqual(prizes(f, "a"), ["manang_wings"]);
    assert.deepEqual(prizes(f, "late"), []);
    f.claimed.push("a/manang_wings");
    assert.deepEqual(prizes(f, "a"), []);
});
test("serpent hide, ward, full second bar, lightning opener and delayed victory", () => {
    const f = start();
    advance(f, 320);
    assert.equal(beat(f), 80);
    assert.ok(exposed(f));
    hit(f, 6);
    assert.equal(f.hp, 391);
    f.tick = 220 * 8 + 20;
    assert.ok(shielded(f));
    assert.equal(hit(f, 6000), false);
    f.tick += 100;
    assert.ok(!shielded(f));
    f.hp = 1;
    hit(f, 8);
    assert.equal(f.hp, 500);
    assert.equal(f.stage, "transform");
    assert.ok(!hit(f, 8));
    advance(f, 60);
    assert.equal(move(f), "Lightning Strike");
    assert.equal(period(f), 185);
    advance(f, 185);
    assert.equal(move(f), "Lightning Breath");
    f.tick += 80;
    hit(f, 8);
    assert.equal(f.hp, 489.8);
    f.hp = 1;
    hit(f, 8);
    advance(f, 199);
    assert.equal(f.stage, "defeat");
    advance(f, 1);
    assert.deepEqual(prizes(f, "a"), ["crystal_sword", "bakunawa_skull"]);
    f.claimed.push("a/crystal_sword");
    assert.deepEqual(prizes(f, "a"), ["bakunawa_skull"]);
    f.test = true;
    assert.deepEqual(prizes(f, "a"), []);
});
test("13 storm moves share their tells with authoritative damage geometry", () => {
    const f = start(true, hills, ["a"], true);
    advance(f, 241);
    const seen = new Set();
    for (let i = 0; i < 13; i++) {
        f.tick = i * 185 + 60;
        seen.add(move(f));
        assert.equal(zones(f).length === 0, move(f) === "Golden Ward");
    }
    assert.equal(seen.size, 13);
    for (const [index, pulses] of [
        [4, [60]],
        [9, [60, 80, 100]],
    ]) {
        const hits = [];
        for (let i = 0; i < 140; i++) {
            f.tick = index * 185 + i;
            if (intersects(f, zones(f)[0], f.aim)) hits.push(i);
        }
        assert.deepEqual(hits, pulses);
    }
});
test("crystals survive save/reload and only guests can break them once", () => {
    let f = start();
    f.guests = ["a", "b"];
    assert.equal(breakCrystal(f, "outsider", 0), false);
    assert.ok(breakCrystal(f, "a", 0));
    assert.ok(!breakCrystal(f, "a", 0));
    f = JSON.parse(JSON.stringify(f));
    assert.ok(breakCrystal(f, "b", 2) && breakCrystal(f, "a", 1));
    assert.equal(f.crystals, 7);
    const writes = [];
    interior(f.slot, (a, b, k) => writes.push([a, b, k]));
    for (const p of crystals(f.slot)) {
        const match = (q) =>
            writes
                .filter(
                    ([a, b]) => q.x >= a.x && q.x <= b.x && q.y >= a.y && q.y <= b.y && q.z >= a.z && q.z <= b.z,
                )
                .at(-1)[2];
        assert.equal(match(p), "minecraft:air");
        assert.equal(match(add(p, 0, -1, 0)), ns + "stomach_tissue");
    }
});
test("Moon bite waits indefinitely until a player interrupts it, without spending HP or granting loot", () => {
    const f = start(true, moon);
    advance(f, 119);
    assert.ok(!hit(f, 8));
    advance(f, 800);
    assert.ok(jaw(f));
    assert.ok(hit(f, 8));
    assert.equal(f.stage, "combat");
    assert.equal(f.hp, 400);
    f.stage = "complete";
    assert.deepEqual(prizes(f, "a"), []);
});

test("craftable items never shadow Bedrock's automatic spawn eggs", () => {
    const ids = new Set(custom("items"));
    for (const file of readdirSync(folder + bp + "entities")) {
        const actor = read(bp + "entities/" + file)["minecraft:entity"].description;
        if (actor.is_spawnable) assert.ok(!ids.has(actor.identifier + "_spawn_egg"));
    }
    const recipe = read(bp + "recipes/bakunawa_spawn_egg.json")["minecraft:recipe_shaped"];
    assert.equal(recipe.result.item, ns + "horned_bakunawa_egg");
    assert.ok(ids.has(recipe.result.item));
});
