import { Direction, GameMode, Player, system, world } from "@minecraft/server";
import { frame } from "./layout.js";
import { roster } from "./roster.js";
import {
    add,
    cells,
    coast,
    compact,
    dist,
    harbor,
    hills,
    home,
    market,
    moon,
    ns,
    Pos,
    pos,
    stars,
    summit,
} from "./terrain.js";
import { busy, dry, get, goHome, held, hint, save, sound, spend, travel } from "./world.js";
import { particle } from "./battle.js";

const portal = ns + "star_portal",
    stone = ns + "parol_stone",
    necklace = ns + "star_necklace",
    ink = "minecraft:glow_ink_sac";
const forming = new Set<string>();
function clear(p: Player, at: Pos, plan: string[], manual = false) {
    const d = p.dimension;
    return cells(plan, at, "#.C").every(
        (q) =>
            d.isChunkLoaded(q) &&
            (!manual || dry(d, add(q, 0, -1, 0))) &&
            [0, 1, 2].every((i) => d.getBlock(add(q, 0, i, 0))?.isAir),
    );
}
export function form(p: Player, ground: Pos, face: Direction) {
    if (forming.has(p.id) || held(p)?.typeId !== necklace) return;
    if (
        p.dimension.id !== home ||
        face !== Direction.Up ||
        !dry(p.dimension, ground) ||
        p.getGameMode() === GameMode.Adventure ||
        ground.y >= p.dimension.heightRange.max - 4
    )
        return hint(p, "Choose dry, solid ground in the Overworld where you can build.");
    const at = [1, 2].map((n) => add(ground, 0, n, 0)).find((q) => clear(p, q, compact));
    if (!at) return hint(p, "Clear a seven-block star and two blocks above it.");
    const id = p.id,
        slot = p.selectedSlotIndex,
        parts = cells(compact, at, "#");
    forming.add(id);
    let t = 0;
    const task = system.runInterval(() => {
        if (
            !p.isValid ||
            p.dimension.id !== home ||
            p.selectedSlotIndex !== slot ||
            held(p)?.typeId !== necklace ||
            dist(p.location, at) > 8 ||
            Math.abs(p.location.y - at.y) > 7 ||
            !p.getComponent("health")?.currentValue
        ) {
            forming.delete(id);
            system.clearRun(task);
            return;
        }
        particle(p.dimension, add(parts[t % parts.length], 0.5, 0.2, 0.5), "minecraft:critical_hit_emitter");
        if (++t < 40) return;
        forming.delete(id);
        system.clearRun(task);
        if (!clear(p, at, compact) || !dry(p.dimension, ground))
            return hint(p, "Formation obstructed. No charge spent.");
        for (const q of parts) p.dimension.setBlockType(q, portal);
        spend(p, 1, true);
        sound(p, "boss_release");
        hint(p, "Jump into the star to reach the festival.");
    });
}
export function parol(p: Player, q: Pos, key: string) {
    const d = p.dimension;
    if (
        d.id !== home ||
        held(p)?.typeId !== key ||
        p.getGameMode() === GameMode.Adventure ||
        dist(p.location, q) > 8
    )
        return;
    if (key === stone) {
        const at = add(q, 0, 1, 0),
            pattern = cells(frame, at, "#C");
        if ((held(p)?.amount ?? 0) < pattern.length && p.getGameMode() !== GameMode.Creative)
            return hint(p, "Hold 28 Parol Stone.");
        if (!clear(p, at, frame, true)) return hint(p, "Find level ground for a 9 × 10 star.");
        for (const v of pattern) d.setBlockType(v, stone);
        spend(p, pattern.length);
        hint(p, "Use glow ink on the center Parol Stone.");
    } else if (key === ink) {
        const points = cells(frame, q, ".C");
        if (
            !cells(frame, q, "#C").every((v) => d.getBlock(v)?.typeId === stone) ||
            !points.every(
                (v) =>
                    (dist(v, q) === 0 || d.getBlock(v)?.isAir) &&
                    d.getBlock(add(v, 0, 1, 0))?.isAir &&
                    d.getBlock(add(v, 0, 2, 0))?.isAir &&
                    dry(d, add(v, 0, -1, 0)),
            )
        )
            return hint(p, "Complete the north-facing Parol star first.");
        for (const v of points) d.setBlockType(v, portal);
        spend(p);
        sound(p, "boss_release");
    }
}
export function portals(p: Player) {
    const a = p.location,
        d = p.dimension,
        id = d.id;
    if (
        busy.has(p.id) ||
        p.getGameMode() === GameMode.Spectator ||
        Number(p.getDynamicProperty(ns + "portal") ?? 0) > world.getAbsoluteTime()
    )
        return;
    if (id === home) {
        const q = pos(Math.floor(a.x), Math.floor(a.y + 0.05), Math.floor(a.z));
        if (!p.isFalling || (d.getBlock(q)?.typeId !== portal && d.getBlock(add(q, 0, -1, 0))?.typeId !== portal))
            return;
        const key = p.id,
            origin = add(q, 0, 1, 0);
        void travel(p, hills, market).then((ok) => {
            if (ok) save("link_" + key, origin);
        });
    } else if (stars[id]) {
        const exits = [stars[id]];
        if (id === hills && get("exit", false)) exits.push(add(coast, 0, 7, 50));
        for (const s of exits) {
            if (dist(a, s) > 6 || Math.abs(a.y - s.y) > 3) continue;
            if (system.currentTick % 10 === 0) hint(p, "Homeward Star · Jump to go home");
            if (
                p.isFalling &&
                a.y < s.y + 2 &&
                d.getBlock(pos(Math.floor(a.x), s.y, Math.floor(a.z)))?.typeId === ns + "parol_lantern"
            ) {
                void goHome(p);
                return;
            }
        }
    }
}
export function residents(d: import("@minecraft/server").Dimension, cx: number, cz: number) {
    const locals = Object.keys(roster);
    locals.forEach((key, i) => {
        const a =
            i === 12
                ? pos(cx, 65, cz + 6)
                : pos(cx + (i % 2 ? 17 : -17) + (i < 6 ? -2 : 2), 66, cz + (Math.floor((i % 6) / 2) - 1) * 18);
        resident(d, key, a);
    });
}
function resident(d: import("@minecraft/server").Dimension, key: string, a: Pos) {
    if (!d.isChunkLoaded(a) || d.getBlock(add(a, 0, -1, 0))?.isAir) return;
    const type = ns + "resident_" + key;
    if (!d.getEntities({ type, location: a, maxDistance: 4 }).length) {
        const npc = d.spawnEntity(type, add(a, 0.5, 0, 0.5));
        npc.nameTag = roster[key].name + " · " + roster[key].role;
    }
}
export function explore(p: Player) {
    const d = p.dimension,
        a = p.location,
        id = d.id;
    if (id === moon) {
        p.addEffect("jump_boost", 35, { amplifier: 2, showParticles: false });
        return;
    }
    if (id !== hills && id !== harbor) return;
    const old = id === harbor,
        center = old ? pos(0, 65, 0) : pos(310, 65, 65);
    if (dist(a, center) < 55) {
        residents(d, center.x, center.z);
        if (dist(a, center) < 29)
            hint(
                p,
                old ? "Legacy Harbor · /island:market" : "Festival Market · Follow the east trail to the junction",
            );
    }
    if (dist(a, pos(400, 65, 35)) < 14) hint(p, "North · Summit    South · Memory Hollow    East · Coast");
    if (dist(a, pos(475, 67, 190)) < 35 && a.y < 83) {
        resident(d, "batiba", pos(475, 67, 190));
        hint(p, "Memory Hollow · Batiba's chamber");
    }
    if (system.currentTick % 800 === 0) {
        const name =
            dist(a, center) < 65
                ? "festival"
                : dist(a, coast) < 90
                  ? "coast"
                  : dist(a, summit) < 100
                    ? "mountain"
                    : "cave";
        sound(p, name + "_ambience");
    }
}
