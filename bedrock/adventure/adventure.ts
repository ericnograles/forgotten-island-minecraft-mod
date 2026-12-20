import { CommandPermissionLevel, Direction, GameMode, Player, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { add, gut, harbor, hills, home, moon, ns, Pos } from "./terrain.js";
import { frame, recipes } from "./layout.js";
import { roster } from "./roster.js";
import { busy, district, goHome, held, hint, recover, stream } from "./world.js";
import { battles, cleanupActor, clearView, crystal, egg, escape, hurt, loadFights, mode, skip } from "./battle.js";
import { cancel, killed, launch, orphan, pursuit, replace, respawn } from "./pursuit.js";
import { boost, brood, flying, gear, incubate } from "./equipment.js";
import { explore, form, parol, portals } from "./travel.js";

const actions: Record<string, [string, (p: Player) => void]> = {
    home: [
        "Return home",
        (p) => {
            if (p.dimension.id === gut)
                return hint(p, "Find all three Memory Crystals, or use /island:recover if stuck.");
            if ([harbor, hills, moon].includes(p.dimension.id)) void goHome(p);
        },
    ],
    harbor: ["Visit Legacy Harbor", (p) => district(p, harbor)],
    market: ["Visit Festival Market", (p) => district(p, hills)],
    rocket: ["Replace a lost Moon Rocket", replace],
    skip: ["Skip my scene", skip],
    cinematics: ["Cycle Full, Reduced and Off", mode],
    recover: ["Recover from a stuck landing", (p) => (p.dimension.id === gut ? escape(p) : recover(p))],
};
const pages = [
    [
        "Finding the festival",
        "Use the necklace on dry Overworld ground. Hold it nearby for two seconds, then jump into the star. Jump on the return star at 310, 99 to go home. At 400, 35 head north for Twilight Summit (535, −215), south for Memory Hollow (475, 190), or east for Moonbreak Coast (820, −65).",
    ],
    [
        "Defeating Manang",
        "Dodge Shadow Dive. Jump the expanding Shriek ring. Get behind Wing Cut. Hit her lower body as she recovers. Collect your wings on the platform 20 blocks south. Jump again as you fall to glide. Sneak to fold your wings.",
    ],
    [
        "Defeating Bakunawa",
        "Move out of the marked areas. Take cover or face Holy Beam with a raised shield. If swallowed, break three glowing crystals along the rising path. Hit the jaw during recovery. The storm form opens with lightning. Collect your rewards at 820, −15.",
    ],
    [
        "Moon Pursuit",
        "If Bakunawa kills you, use your Moon Rocket under open sky after respawning. Stay aboard. Strike the lowered jaw after the bite to start the two-form rematch. The coastal victory alone awards island loot.",
    ],
    [
        "Companions",
        Object.values(roster)
            .map((v) => v.name + " · " + v.gift.slice(10).replace(/_/g, " "))
            .join("\n") +
            "\nOffer three gifts, then use your whistle. A horned egg hatches after one loaded minute with its owner in the dimension. Feed the baby prismarine crystals.",
    ],
    [
        "Crystal arsenal",
        "Tap Sneak while holding Crystal for a poison and fire burst, Sapphire Soul to locate monsters, or Phoenix for a fireball. Release between uses. Repair swords with netherite and armor with Prismatic Crystals.",
    ],
    [
        "Parol star",
        "Crouch-use a stack of 28 Parol Stone on flat ground or lay this plan facing north. Use glow ink on the center.\n" +
            frame.join("\n"),
    ],
    ...recipes.map((r) => [r.split("\n")[0] + " recipe", r]),
];
async function guide(p: Player) {
    const menu = new ActionFormData().title("Forgotten Island").body("Field guide · Travel and controls");
    for (const [title] of Object.values(actions)) menu.button(title);
    for (const [title] of pages) menu.button(title);
    const { selection } = await menu.show(p);
    if (selection === undefined || !p.isValid) return;
    const action = Object.values(actions)[selection];
    if (action) return action[1](p);
    const [title, body] = pages[selection - Object.keys(actions).length];
    const result = await new ActionFormData().title(title).body(body).button("Back").show(p);
    if (!result.canceled && p.isValid) await guide(p);
}
const debounce = new Map<string, number>();
function use(p: Player, id: string, block?: Pos, face?: Direction) {
    if (
        !p.isValid ||
        p.getGameMode() === GameMode.Spectator ||
        held(p)?.typeId !== id ||
        (debounce.get(p.id) ?? -10) > system.currentTick
    )
        return;
    if (id === ns + "creature_guide") {
        void guide(p).catch(() => {});
    } else if (p.dimension.id === gut) return;
    else if (id === ns + "moon_rocket") launch(p);
    else if (id === ns + "star_necklace" && block && face) form(p, block, face);
    else if (id.endsWith("_egg")) {
        const q =
            block ?? p.getBlockFromViewDirection({ maxDistance: 7, includeLiquidBlocks: true })?.block.location;
        if (!q) return hint(p, "Aim at the ground or water.");
        if (id === ns + "horned_bakunawa_egg") incubate(p, add(q, 0, 1, 0));
        else egg(p, q, id);
    } else return;
    debounce.set(p.id, system.currentTick + 5);
}
system.beforeEvents.startup.subscribe(({ customCommandRegistry, itemComponentRegistry }) => {
    for (const [key, [description, action]] of Object.entries(actions)) {
        customCommandRegistry.registerCommand(
            {
                name: "island:" + key,
                description,
                permissionLevel: CommandPermissionLevel.Any,
                cheatsRequired: false,
            },
            (origin) => {
                const p = origin.sourceEntity;
                if (p instanceof Player)
                    system.run(() => {
                        if (p.isValid) action(p);
                    });
                return undefined;
            },
        );
    }
    itemComponentRegistry.registerCustomComponent(ns + "use", {
        onUse: (e) => {
            if (e.itemStack) use(e.source, e.itemStack.typeId);
        },
        onUseOn: (e) => {
            if (e.source instanceof Player) use(e.source, e.itemStack.typeId, e.block.location, e.blockFace);
        },
    });
});
world.beforeEvents.playerInteractWithBlock.subscribe((e) => {
    const p = e.player,
        d = p.dimension.id,
        key = e.itemStack?.typeId ?? "",
        block = e.block.typeId,
        at = e.block.location,
        face = e.blockFace;
    if (d === gut) {
        e.cancel = true;
        return;
    }
    if ([hills, harbor, moon].includes(d) && /:(bed|respawn_anchor)$/.test(block)) {
        e.cancel = true;
        return;
    }
    if (
        d === home &&
        ((key === ns + "parol_stone" && p.isSneaking && face === Direction.Up) ||
            (key === "minecraft:glow_ink_sac" && block === ns + "parol_stone"))
    ) {
        e.cancel = true;
        if (e.isFirstEvent)
            system.run(() => {
                if (p.isValid) parol(p, at, key);
            });
    }
    if (key === "minecraft:firework_rocket" && flying(p)) {
        e.cancel = true;
        if (e.isFirstEvent)
            system.run(() => {
                if (p.isValid) boost(p);
            });
    }
});
world.beforeEvents.itemUse.subscribe((e) => {
    const p = e.source;
    if (p.dimension.id === gut && e.itemStack.typeId !== ns + "creature_guide") e.cancel = true;
    if (e.itemStack.typeId === "minecraft:firework_rocket" && flying(p)) {
        e.cancel = true;
        system.run(() => {
            if (p.isValid) boost(p);
        });
    }
});
world.beforeEvents.playerBreakBlock.subscribe((e) => {
    if (e.player.dimension.id !== gut) return;
    e.cancel = true;
    const p = e.player,
        at = e.block.location;
    if (e.block.typeId === ns + "stomach_crystal")
        system.run(() => {
            if (p.isValid) crystal(p, at);
        });
});
world.beforeEvents.playerInteractWithEntity.subscribe((e) => {
    const p = e.player,
        t = e.target;
    if (t.typeId.startsWith(ns + "resident_")) {
        e.cancel = true;
        const info = roster[t.typeId.slice((ns + "resident_").length)];
        if (info)
            system.run(() => {
                if (p.isValid) hint(p, info.name + " · " + info.role + " · " + info.ability);
            });
    } else if (t.typeId === ns + "rocket" || p.dimension.id === gut) e.cancel = true;
});
world.beforeEvents.entityHurt.subscribe(hurt);
world.afterEvents.entityDie.subscribe((e) => {
    if (e.deadEntity instanceof Player) killed(e.deadEntity, e.damageSource.damagingEntity);
});
world.afterEvents.entityLoad.subscribe(({ entity }) =>
    system.run(() => {
        cleanupActor(entity);
        orphan(entity);
    }),
);
world.afterEvents.playerSpawn.subscribe(({ player }) =>
    system.run(() => {
        if (player.isValid) {
            clearView(player);
            respawn(player);
        }
    }),
);
world.afterEvents.playerDimensionChange.subscribe(({ player }) => clearView(player));
world.afterEvents.playerLeave.subscribe(({ playerId }) => {
    cancel(playerId);
    debounce.delete(playerId);
});
world.afterEvents.worldLoad.subscribe(() => {
    loadFights();
    system.runInterval(() => {
        const players = world.getAllPlayers();
        if (!players.length) return;
        stream(players);
        battles(players);
        pursuit(players);
        if (system.currentTick % 20 === 0) brood(players);
        for (const p of players) {
            if (!p.isValid || busy.has(p.id)) continue;
            gear(p);
            portals(p);
            if (system.currentTick % 20 === 0) explore(p);
            if ([harbor, hills, moon].includes(p.dimension.id) && p.location.y < 32) recover(p);
        }
    });
});
