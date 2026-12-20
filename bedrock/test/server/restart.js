import { system, world } from "@minecraft/server";
import { stage } from "./world.js";
import { crystals, dock, gut, harbor, ns, pos } from "./terrain.js";
import { fights } from "./battle.js";
world.afterEvents.worldLoad.subscribe(() =>
    system.run(async () => {
        try {
            const f = fights.find((a) => a.key === "test2");
            if (f?.hp !== 377 || f.crystals !== 1 || f.guests[0] !== "guest") throw Error("Encounter journal");
            await stage(gut, pos(256, 65, -4), (d) => {
                const [a, b, c] = crystals(f.slot);
                if (!d.getBlock(a).isAir || ![b, c].every((q) => d.getBlock(q).typeId === ns + "stomach_crystal"))
                    throw Error("Crystal persistence");
            });
            await stage(harbor, dock, (d) => {
                if (d.getBlock(pos(3, 65, 40)).typeId !== "minecraft:gold_block")
                    throw Error("Player edit overwritten");
            });
            console.warn("FI_QA saved terrain, HP, guests and crystals restored");
        } catch (e) {
            console.warn("FI_QA_FAIL", e, e.stack);
        }
        console.warn("FI_QA_END");
    }),
);
