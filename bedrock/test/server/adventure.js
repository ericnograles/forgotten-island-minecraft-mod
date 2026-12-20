// Inject ONLY into an isolated, disposable GameTest world. Simulated players
// do not load chunks, so reserve test locations separately from pack staging.
import { system, world, GameMode, ItemStack, EquipmentSlot, Direction } from "@minecraft/server";
import { spawnSimulatedPlayer } from "@minecraft/server-gametest";
import { travel, get, held, goHome, save } from "./world.js";
import { home, harbor, hills, moon, gut, market, dock, coast, summit, pos, add, ns, crystals } from "./terrain.js";
import { fights } from "./battle.js";
const wait = (n) => system.waitTicks(n);
const log = (...args) => console.warn("FI_QA", ...args);
const check = (v, msg) => {
    if (!v) throw Error(msg);
};
async function test() {
    const manager = world.tickingAreaManager,
        entry = pos(48, 222, 48);
    log("capacity", manager.maxChunkCount);
    for (const [id, point] of [
        [home, entry],
        [hills, market],
        [hills, coast],
        [gut, pos(128, 65, 8)],
        [moon, pos(0, 65, 0)],
        [hills, summit],
    ]) {
        const key = "fi_test_" + id.slice(ns.length) + point.x;
        if (manager.hasTickingArea(key)) manager.removeTickingArea(key);
        await manager.createTickingArea(key, {
            dimension: world.getDimension(id),
            from: add(point, -12, 0, -12),
            to: add(point, 12, 0, 12),
        });
    }
    const d = world.getDimension(home);
    for (let x = -7; x <= 7; x++)
        for (let z = -7; z <= 7; z++) d.setBlockType(add(entry, x, -1, z), "minecraft:stone");
    const p = spawnSimulatedPlayer({ ...add(entry, 0, 0, 2), dimension: d }, "Navigator", GameMode.Survival);
    await wait(8);
    const equip = (key) =>
        p.getComponent("equippable").setEquipment(EquipmentSlot.Mainhand, new ItemStack(ns + key));
    for (let x = -4; x <= 4; x++)
        for (let z = -4; z <= 4; z++) d.setBlockType(add(entry, x, 0, z), "minecraft:air");
    equip("star_necklace");
    log("use", p.useItemInSlotOnBlock(p.selectedSlotIndex, add(entry, 0, -1, 0), Direction.Up));
    await wait(50);
    const necklace = held(p);
    check(
        d.getBlock(entry).typeId === ns + "star_portal" && necklace.getComponent("durability").damage === 1,
        "Necklace formation and charge",
    );
    p.teleport(add(entry, 0.5, 2, 0.5));
    await wait(45);
    log("portal", p.dimension.id, JSON.stringify(p.location));
    check(p.dimension.id === hills, "Market portal");
    await travel(p, harbor, dock);
    check(p.dimension.id === harbor, "Harbor");
    await goHome(p);
    check(p.dimension.id === home && Math.abs(p.location.x - entry.x) < 6, "Personal return");
    await travel(p, hills, add(coast, 0, 0, 7));
    const f = fights.find((a) => a.key === "coast");
    await wait(15);
    log("fight", f.stage, f.tick);
    f.tick = 239;
    await wait(80);
    log("swallow", f.stage, f.tick, p.dimension.id, JSON.stringify(p.location), f.guests.length);
    check(p.dimension.id === gut, "Swallow");
    for (const at of crystals(f.slot)) {
        p.teleport(add(at, 0.5, 0, 1.5));
        await wait(6);
        log("break", p.breakBlock(at, Direction.South));
        await wait(15);
        log("bits", f.crystals);
    }
    await wait(24);
    log("escape", p.dimension.id);
    check(p.dimension.id === hills, "Ejection");
    const a = p.dimension.getEntities({ type: ns + "bakunawa_boss" })[0];
    await wait(70);
    p.applyDamage(100, { cause: "entityAttack", damagingEntity: a });
    await wait(15);
    log("respawn", p.respawn());
    await wait(15);
    log("rocket", held(p)?.typeId, p.dimension.id);
    check(held(p)?.typeId === ns + "moon_rocket", "Death reward");
    await travel(p, hills, market);
    const slot = p.selectedSlotIndex;
    check(p.useItemInSlot(slot), "Rocket item use");
    await wait(240);
    const lunar = fights.find((v) => v.dim === moon);
    log("lunar", p.dimension.id, p.location.y, lunar?.stage, lunar?.tick);
    check(p.dimension.id === moon && Math.abs(p.location.y - 65) < 1 && lunar, "Rocket landing");
    check(!get("pursuit_" + p.id, false), "Ticket spent");
    await wait(120);
    check(lunar.stage === "entrance" && lunar.tick === 120, "Jaw lock");
    const boss = (key) => p.dimension.getEntities({ type: ns + key + (key === "body_part" ? "" : "_boss") })[0];
    const strike = async (key) => {
        const entity = boss(key);
        check(entity?.isValid, "Actor " + key);
        entity.applyDamage(7, { cause: "entityAttack", damagingEntity: p });
        await wait(12);
    };
    await strike("bakunawa");
    check(lunar.stage === "combat" && lunar.hp === 400, "Bite interrupt");
    await strike("body_part");
    check(lunar.hp < 400, "Body damage");
    const defeat = async (state, key) => {
        equip("crystal_sword");
        state.hp = 2;
        await strike(key);
        if (key === "bakunawa") {
            check(state.stage === "transform" && state.hp === 500, "Transformation");
            await wait(60);
            check(boss(key).getComponent("variant").value === 1, "Second form");
            state.hp = 2;
            await strike(key);
        }
        check(state.stage === "defeat", "Defeat " + key);
        state.tick = key === "manang" ? 109 : 199;
        await wait(5);
        check(state.stage === "complete", "Complete " + key);
    };
    await defeat(lunar, "bakunawa");
    check(lunar.claimed.length === 0, "No lunar loot");
    log("Moon freed");
    await travel(p, hills, add(summit, 0, 0, 6));
    await wait(5);
    const manang = fights.find((a) => a.key === "summit");
    manang.tick = 119;
    await wait(3);
    manang.hp = 110;
    await strike("manang");
    check(manang.phase === 2, "Separation");
    await defeat(manang, "manang");
    p.teleport(add(summit, 0, 0, 20));
    await wait(20);
    check(manang.claimed.length === 1, "Wings");
    log("Manang complete");
    await travel(p, hills, add(coast, 0, 0, 8));
    await wait(5);
    f.tick = 239;
    await wait(3);
    await defeat(f, "bakunawa");
    await travel(p, hills, pos(820, 73, -15));
    await wait(30);
    check(f.claimed.length === 2 && get("exit", false), "Dais rewards and exit");
    await travel(p, hills, market);
    const nest = add(market, 3, 0, 0);
    equip("horned_bakunawa_egg");
    p.useItemInSlotOnBlock(p.selectedSlotIndex, add(nest, 0, -1, 0), Direction.Up);
    await wait(3);
    const eggs = get("eggs", []);
    check(eggs.length === 1, "Egg incubation");
    eggs[0].seconds = 59;
    save("eggs", eggs);
    await wait(22);
    const pet = p.dimension.getEntities({ type: ns + "bakunawa" })[0];
    check(pet?.getComponent("tameable")?.tamedToPlayerId === p.id, "Hatchling owner");
    pet.setDynamicProperty(ns + "age", 1199);
    await wait(22);
    check(pet.getDynamicProperty(ns + "age") === undefined, "Adult growth");
    log("Campaign complete");
    p.disconnect();
}
world.afterEvents.worldLoad.subscribe(() =>
    system.run(async () => {
        try {
            await test();
        } catch (e) {
            console.warn("FI_QA_FAIL", e, e.stack);
        }
        console.warn("FI_QA_END");
    }),
);
