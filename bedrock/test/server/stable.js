// Stable API smoke test. Save a partially completed, isolated crystal objective.
import { system, world } from "@minecraft/server";
import { stage, chamber, landing, save } from "./world.js";
import { harbor, hills, moon, gut, market, dock, coast, summit, pos, crystals } from "./terrain.js";
import { fight } from "./encounter.js";
import { persist } from "./battle.js";
world.afterEvents.worldLoad.subscribe(() =>
    system.run(async () => {
        try {
            for (const [id, at] of [
                [harbor, dock],
                [hills, market],
                [hills, summit],
                [hills, coast],
                [gut, pos(256, 65, -4)],
                [moon, pos(0, 65, 19)],
                [hills, pos(475, 67, 190)],
                [hills, pos(820, 73, -15)],
            ]) {
                await stage(id, at, (d) => {
                    if (id === gut) {
                        chamber(d, 2, 1);
                        if (!d.getBlock(crystals(2)[0]).isAir) throw Error("Crystal was not cleared");
                    }
                    const safe = landing(d, at);
                    if (!safe || safe.y !== at.y || Math.floor(safe.x) !== at.x || Math.floor(safe.z) !== at.z)
                        throw Error("Landing " + JSON.stringify(at));
                    console.warn("FI_QA terrain", id, JSON.stringify(safe));
                    if (at === dock) d.setBlockType(pos(3, 65, 40), "minecraft:gold_block");
                });
            }
            const f = fight("test2", hills, pos(1100, 70, 0), true, 2, true);
            Object.assign(f, {
                stage: "combat",
                hp: 377,
                max: 400,
                attempt: 1,
                guests: ["guest"],
                members: ["guest"],
                crystals: 1,
            });
            save("arenas", ["summit", "coast", "test2"]);
            save("next_arena", 3);
            persist(f);
        } catch (e) {
            console.warn("FI_QA_FAIL", e, e.stack);
        }
        console.warn("FI_QA_END");
    }),
);
