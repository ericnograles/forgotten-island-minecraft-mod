// A serializable journal. Only the world tick and validated hits change shared
// time. Local camera settings never change a fight or another player's view.
import { add, dist, moon, Pos, pos } from "./terrain.js";

export type Stage = "ready" | "entrance" | "combat" | "transform" | "defeat" | "complete";
export interface Fight {
    key: string;
    dim: string;
    center: Pos;
    serpent: boolean;
    slot: number;
    test: boolean;
    direct: boolean;
    stage: Stage;
    phase: number;
    tick: number;
    empty: number;
    attempt: number;
    hp: number;
    max: number;
    members: string[];
    claimed: string[];
    guests: string[];
    crystals: number;
    struck: string[];
    aim: Pos;
}
export function fight(
    key: string,
    dim: string,
    center: Pos,
    serpent: boolean,
    slot: number,
    test = false,
    direct = false,
): Fight {
    return {
        key,
        dim,
        center,
        serpent,
        slot,
        test,
        direct,
        stage: "ready",
        phase: 1,
        tick: 0,
        empty: 0,
        attempt: 0,
        hp: 0,
        max: 0,
        members: [],
        claimed: [],
        guests: [],
        crystals: 0,
        struck: [],
        aim: center,
    };
}
export const radius = (f: Fight) => (f.serpent ? 38 : 29);
export const inside = (f: Fight, p: Pos) => Math.abs(p.y - f.center.y) < 48 && dist(p, f.center) < radius(f);
export const dais = (f: Fight) => add(f.center, 0, f.serpent ? 8 : 0, f.serpent ? 50 : 20);
export const scene = (f: Fight) => ["entrance", "defeat", "transform"].includes(f.stage);
export const jaw = (f: Fight) => f.dim === moon && f.stage === "entrance" && f.tick >= 120;
export const period = (f: Fight) => (f.serpent ? (f.phase === 1 ? 220 : 185) : f.phase === 1 ? 180 : 155);
export const beat = (f: Fight) => f.tick % period(f);
export const turn = (f: Fight) => Math.floor(f.tick / period(f));
const attacks = [
    "Chomp",
    "Tentacles",
    "Holy Beam",
    "Moon Rocks",
    "Lunar Tide",
    "Eclipse Breath",
    "Fireballs",
    "Atomic Breath",
    "Golden Ward",
    "Tail Whip",
    "Horn Slash",
    "Lightning Strike",
    "Lightning Breath",
];
export function move(f: Fight) {
    const n = turn(f);
    if (!f.serpent) return ["Shadow Dive", "Shriek", "Wing Cut"][n % 3];
    return attacks[f.phase === 1 ? n % 11 : (n + 11) % 13];
}
export const shielded = (f: Fight) => move(f) === "Golden Ward" && beat(f) >= 20 && beat(f) < 120;
export function exposed(f: Fight) {
    const m = move(f);
    return beat(f) >= (m === "Golden Ward" ? 120 : m === "Atomic Breath" ? 130 : m === "Fireballs" ? 92 : 80);
}
function phase(f: Fight, stage: Stage) {
    f.stage = stage;
    f.tick = 0;
    f.struck = [];
}
export function tick(f: Fight, visitors: string[], targets: Pos[], occupied: boolean) {
    if (f.stage === "complete") return;
    if (f.stage === "defeat") {
        if (++f.tick >= (f.serpent ? 200 : 110)) phase(f, "complete");
        return;
    }
    if (!visitors.length) {
        if (f.stage !== "ready" && occupied && ++f.empty >= 200) {
            const { key, dim, center, serpent, slot, test, direct, attempt } = f;
            Object.assign(f, fight(key, dim, center, serpent, slot, test, direct), { attempt });
        }
        return;
    }
    f.empty = 0;
    for (const key of visitors) if (!f.members.includes(key)) f.members.push(key);
    if (f.stage === "ready") {
        f.attempt++;
        f.phase = f.direct ? 2 : 1;
        f.hp = f.max = (f.serpent ? (f.direct ? 500 : 400) : 220) * (1 + 0.5 * Math.min(2, visitors.length - 1));
        phase(f, "entrance");
        return;
    }
    if (f.stage === "entrance") {
        if (!jaw(f) && ++f.tick >= (f.serpent ? 240 : 120)) phase(f, "combat");
    } else if (f.stage === "transform") {
        if (++f.tick >= 60) phase(f, "combat");
    } else if (targets.length) {
        if (!beat(f)) {
            f.aim = targets[turn(f) % targets.length];
            f.struck = [];
        }
        f.tick++;
    }
}
export function hit(f: Fight, raw: number) {
    if (jaw(f)) {
        phase(f, "combat");
        return true;
    }
    if (f.stage !== "combat" || !Number.isFinite(raw) || raw <= 0 || shielded(f)) return false;
    const base = raw <= 8 ? raw : 8 + 3 * Math.log1p((raw - 8) / 8);
    f.hp = Math.max(0, f.hp - base * (exposed(f) ? 1.5 : 0.6) * (f.serpent && f.phase === 2 ? 0.85 : 1));
    if (f.serpent && f.phase === 1 && !f.hp) {
        f.hp = f.max *= 1.25;
        f.phase = 2;
        phase(f, "transform");
    } else if (!f.hp) phase(f, "defeat");
    else if (!f.serpent && f.phase === 1 && f.hp <= f.max / 2) {
        f.phase = 2;
        phase(f, "combat");
    }
    return true;
}
export function prizes(f: Fight, id: string) {
    if (f.test || f.dim === moon || f.stage !== "complete" || !f.members.includes(id)) return [];
    return (f.serpent ? ["crystal_sword", "bakunawa_skull"] : ["manang_wings"]).filter(
        (item) => !f.claimed.includes(id + "/" + item),
    );
}
export function breakCrystal(f: Fight, id: string, index: number) {
    if (!f.guests.includes(id) || index < 0 || index >= 3 || f.crystals & (1 << index)) return false;
    f.crystals |= 1 << index;
    return true;
}
export function basin(inUse: number[]) {
    let x = 0;
    while (inUse.some((a) => Math.abs(a - x) < 128)) x += 256;
    return pos(x, 65, 0);
}
export function direction(a: Pos, b: Pos) {
    const n = dist(a, b);
    return n < 0.001 ? pos(0, 0, 1) : pos((b.x - a.x) / n, 0, (b.z - a.z) / n);
}
export function mouth(f: Fight) {
    const m = move(f),
        c = f.center,
        t = beat(f);
    if (f.stage === "entrance") {
        const r = Math.min(1, f.tick / (f.dim === moon ? 120 : f.serpent ? 210 : 100));
        return add(c, 0, (1 - r) * (f.serpent ? 15 : 8), f.serpent ? -18 * (1 - r) : 0);
    }
    if (f.stage === "defeat") return add(c, 0, Math.min(16, f.tick / 10), -f.tick * 0.06);
    if (f.stage === "transform") return add(c, 0, 8 * Math.sin((f.tick * Math.PI) / 60), -3);
    if (m === "Chomp" || m === "Shadow Dive" || m === "Horn Slash") {
        const r = Math.min(1, Math.max(0, Math.min((t - 35) / 25, (94 - t) / 27)));
        return add(c, (f.aim.x - c.x) * r, (1 - r) * (t < 80 ? 4 : 0), (f.aim.z - c.z) * r);
    }
    return exposed(f) ? c : add(c, 0, f.serpent ? 1 : 2, f.serpent ? -6 : 0);
}

// One geometry definition for the tell, impact and damage test.
export interface Zone {
    kind: "disk" | "ring" | "line" | "fan" | "sweep";
    at: Pos;
    end?: Pos;
    r: number;
    when: number;
    until: number;
    damage: number;
}
export function zones(f: Fight): Zone[] {
    const m = move(f),
        c = f.center,
        a = f.aim,
        t = beat(f);
    const disk = (at: Pos, r: number, damage: number, when = 60): Zone => ({
        kind: "disk",
        at,
        r,
        damage,
        when,
        until: when,
    });
    const power = (f.phase === 1 ? 6 : 8) + (f.serpent ? 2 : 0);
    if (m === "Golden Ward") return [];
    if (m === "Chomp" || m === "Shadow Dive" || m === "Moon Rocks")
        return [disk(a, m === "Moon Rocks" ? 6 : 4, f.serpent ? 9 : power)];
    if (m === "Tentacles")
        return [
            [0, 0],
            [8, 0],
            [0, 8],
            [-8, 0],
            [0, -8],
        ].map(([x, z]) => {
            let p = add(a, x, 0, z);
            const u = direction(c, p);
            if (dist(c, p) > 34) p = add(c, u.x * 34, 0, u.z * 34);
            return disk(p, 2.7, 7);
        });
    if (m === "Lightning Strike")
        return [-1, 0, 1].map((i) => disk(add(a, i * 6, 0, i ? -3 : 0), 3, 9, 60 + i * 8));
    if (m === "Fireballs") return [-1, 0, 1].map((i) => disk(add(a, i * 5, 0, 0), 3, 9, 76 + i * 8));
    if (m === "Shriek" || m === "Lunar Tide")
        return [{ ...disk(c, Math.max(0, t - 60) * (f.serpent ? 3.1 : 1.5), power), kind: "ring", until: 79 }];
    if (m === "Wing Cut" || m === "Eclipse Breath")
        return [{ ...disk(c, radius(f), power), kind: "fan", end: a, until: 79 }];
    if (m === "Tail Whip" || m === "Horn Slash") {
        const sweep = (n: number) => {
            const angle = Math.atan2(a.z - c.z, a.x - c.x) + (m === "Tail Whip" ? 1 : -1) * (n - 61) * 0.14;
            const r = Math.max(4, dist(c, a));
            return add(c, Math.cos(angle) * r, 1, Math.sin(angle) * r);
        };
        const n = Math.max(52, Math.min(70, t));
        return [{ ...disk(sweep(n - 1), 3, 5, 52), kind: "sweep", end: sweep(n), until: 70 }];
    }
    const start = add(c, 0, 1.4, -6),
        unit = direction(start, a);
    return [
        {
            ...disk(
                start,
                m === "Atomic Breath" ? 1.5 : 1,
                m === "Atomic Breath" ? 1 : m === "Holy Beam" ? 10 : 8,
            ),
            kind: "line",
            end: add(start, unit.x * 56, 0, unit.z * 56),
            until: m === "Atomic Breath" ? 119 : 60,
        },
    ];
}
export function intersects(f: Fight, z: Zone, p: Pos) {
    const t = beat(f);
    if (t < z.when || t > z.until || (move(f) === "Atomic Breath" && t % 20 !== 0)) return false;
    const d = dist(z.at, p);
    if (z.kind === "disk") return d <= z.r && Math.abs(p.y - z.at.y) < 4;
    if (z.kind === "ring") return Math.abs(d - z.r) < 1.6 && p.y - z.at.y < 1.1;
    const b = z.end!,
        v = direction(z.at, b),
        w = direction(z.at, p);
    const dot = v.x * w.x + v.z * w.z;
    if (z.kind === "fan") return d < z.r && dot > (f.serpent ? 0.985 : 0.77) && p.y - z.at.y < 4;
    const r = Math.max(0, Math.min(dist(z.at, b), dot * d));
    return dist(p, add(z.at, v.x * r, 0, v.z * r)) < z.r && Math.abs(p.y + 1 - z.at.y) < 2;
}
