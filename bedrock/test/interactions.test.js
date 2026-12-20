import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MinecraftItemTypes, MinecraftEffectTypes } from "@minecraft/vanilla-data";
import { roster } from "../build/behavior_pack/scripts/roster.js";
import { interact, powers, species } from "../build/behavior_pack/scripts/companions.js";

const prefix = "forgotten_island:";
const whistle = prefix + "friendship_whistle";
const read = path => JSON.parse(readFileSync(new URL("../build/" + path, import.meta.url)));

function fixture(id) {
    const events = [], properties = new Map(), effects = [], riders = [], calls = [];
    const slot = { amount: 4, type: roster[id].gift,
        getItem() { return this.amount ? { typeId: this.type } : undefined; },
        setItem(item) { this.type = item?.typeId; this.amount = item?.amount ?? 0; } };
    const dimension = { id: "overworld", getEntities: () => [], playSound: key => calls.push(key) };
    const entity = { isValid: true, location: { x: 0, y: 64, z: 0 }, dimension,
        addEffect: name => effects.push(name), removeEffect() {}, extinguishFire() {} };
    const player = { ...entity, id: "owner", getGameMode: () => "Survival",
        onScreenDisplay: { setActionBar() {} }, getComponent: () => ({ container: { getSlot: () => slot } }) };
    const tameable = { isTamed: false, tame(player) { this.isTamed = true; this.tamedToPlayerId = player.id; return true; } };
    const health = { currentValue: 10, effectiveMax: 18, setCurrentValue(v) { this.currentValue = v; } };
    const rideable = { getRiders: () => riders, addRider(player) { riders.push(player.id); return true; } };
    const pet = { ...entity, id: "companion", typeId: prefix + id,
        getComponent: key => ({ tameable, health, rideable })[key],
        triggerEvent: name => events.push(name),
        setDynamicProperty: (key, value) => properties.set(key, value),
        getDynamicProperty: key => properties.get(key) };
    function use(item, now = 0, sneak = false, actor = player) {
        slot.type = item;
        interact(actor, pet, now, item, sneak);
    }
    function bond() { for (let i = 0; i < 3; i++) use(roster[id].gift); }
    return { pet, player, tameable, events, slot, health, effects, riders, calls, use, bond };
}

test("both manifests, script entry point, version and reciprocal pack links", () => {
    const bp = read("behavior_pack/manifest.json"), rp = read("resource_pack/manifest.json");
    for (const [a, b] of [[bp, rp], [rp, bp]]) {
        assert.deepEqual(a.dependencies[0], { uuid: b.header.uuid, version: b.header.version });
    }
    assert.equal(bp.modules[1].entry, "scripts/main.js");
    assert.equal(bp.dependencies[1].version, JSON.parse(readFileSync("package.json")).devDependencies["@minecraft/server-legacy"].split("@").pop());
    assert.equal(new Set([bp.header, rp.header, ...bp.modules, ...rp.modules].map(m => m.uuid)).size, 5);
    assert.equal(Object.keys(roster).length, 13);
    assert.equal(species("minecraft:wolf"), undefined);
    assert.equal(species(prefix + "toString"), undefined);
});

for (const [id, info] of Object.entries(roster)) {
    test(id + " has matching geometry, items, sounds, behaviors and abilities", () => {
        const bp = read("behavior_pack/entities/" + id + ".json")["minecraft:entity"];
        const client = read("resource_pack/entity/" + id + ".entity.json")["minecraft:client_entity"].description;
        const geometry = read("resource_pack/models/entity/" + id + ".geo.json")["minecraft:geometry"][0];
        assert.equal(bp.description.identifier, prefix + id);
        assert.equal(client.identifier, bp.description.identifier);
        assert.equal(client.geometry.default, geometry.description.identifier);
        const bones = new Set();
        for (const bone of geometry.bones) {
            if (bone.parent) assert.ok(bones.has(bone.parent));
            assert.ok(!bones.has(bone.name));
            bones.add(bone.name);
        }
        const motion = read("resource_pack/animations/companions.animation.json").animations[client.animations.motion];
        assert.ok(Object.keys(motion.bones).every(b => bones.has(b)));
        const sounds = read("resource_pack/sounds/sound_definitions.json").sound_definitions;
        const sound = sounds["forgottenisland." + id + "_call"].sounds[0];
        assert.equal(readFileSync("build/resource_pack/" + sound + ".ogg").toString("ascii", 0, 4), "OggS");
        assert.equal(readFileSync("build/resource_pack/" + client.textures.default + ".png").toString("ascii", 1, 4), "PNG");
        const charm = read("behavior_pack/items/" + id + "_charm.json")["minecraft:item"];
        assert.equal(charm.components["minecraft:entity_placer"].entity, prefix + id);
        const recipe = read("behavior_pack/recipes/" + id + "_charm.json")["minecraft:recipe_shapeless"];
        assert.equal(recipe.result.item, charm.description.identifier);
        assert.ok(recipe.ingredients.every(i => Object.values(MinecraftItemTypes).includes(i.item)));
        assert.ok(Object.values(MinecraftEffectTypes).includes("minecraft:" + powers[id][0]));
        assert.equal(!!bp.component_groups[prefix + "bonded"]["minecraft:rideable"], info.mount);
    });
    test(id + " bonds after three gifts and restricts abilities, rides and modes to its owner", () => {
        const f = fixture(id);
        f.use("minecraft:dirt");
        assert.equal(f.slot.amount, 4);
        for (let i = 1; i <= 3; i++) {
            f.use(info.gift);
            assert.equal(f.tameable.isTamed, i === 3);
            assert.equal(f.slot.amount, 4 - i);
        }
        const stranger = { ...f.player, id: "stranger" };
        for (const item of [whistle, undefined, info.gift]) f.use(item, 1, false, stranger);
        assert.deepEqual(f.calls, []);
        assert.deepEqual(f.riders, []);
        assert.equal(f.slot.amount, 1);
        f.use(whistle, 10);
        f.use(whistle, 249);
        assert.deepEqual(f.calls, ["forgottenisland." + id + "_call"]);
        assert.deepEqual(f.effects, [powers[id][0], powers[id][0]]);
        f.use(whistle, 250);
        assert.equal(f.calls.length, 2);
        f.use(undefined, 260, true);
        f.use(undefined, 270, true);
        f.use(whistle, 280, true);
        f.use(whistle, 290, true);
        assert.deepEqual(f.events.slice(-4), ["stay", "follow", "defend", "passive"].map(s => prefix + s));
        f.use(undefined);
        assert.equal(f.riders.length, Number(info.mount));
        f.use(info.gift);
        assert.equal(f.health.currentValue, 16);
        assert.equal(f.slot.amount, 0);
    });
}

test("delayed requests reject swapped items, remote players and invalid entities", () => {
    const f = fixture("raww");
    interact(f.player, f.pet, 0, "minecraft:apple", false);
    f.player.location = { x: 90, y: 64, z: 0 };
    f.use(roster.raww.gift);
    f.player.location = f.pet.location;
    f.pet.isValid = false;
    f.use(roster.raww.gift);
    assert.equal(f.slot.amount, 4);
});

test("creative gifts are free and a failed tame does not consume the last gift", () => {
    const f = fixture("datu");
    f.player.getGameMode = () => "Creative";
    f.bond();
    assert.equal(f.slot.amount, 4);
    const blocked = fixture("mermahn");
    blocked.tameable.tame = () => false;
    blocked.bond();
    assert.equal(blocked.slot.amount, 2);
    assert.equal(blocked.tameable.isTamed, false);
});
