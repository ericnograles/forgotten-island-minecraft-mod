// Keep the fields continuous across chunk boundaries. Coordinates and heights match
// IslandLayout, MountainTerrain and LunarGenerator in the Java source.
import { routes } from "./layout.js";

export const ns = "forgotten_island:";
export const harbor = ns + "forgotten_island",
    hills = ns + "highlands",
    gut = ns + "bakunawa_interior",
    moon = ns + "moon",
    home = "minecraft:overworld";
export type Pos = { x: number; y: number; z: number };
export const pos = (x: number, y: number, z: number): Pos => ({ x, y, z });
export const add = (p: Pos, x: number, y: number, z: number) => pos(p.x + x, p.y + y, p.z + z);
export const dist = (p: Pos, q: Pos) => Math.hypot(p.x - q.x, p.z - q.z);
export const market = pos(310, 65, 85),
    dock = pos(0, 65, 40),
    coast = pos(820, 65, -65),
    summit = pos(535, 105, -215);
export const stars = { [hills]: pos(310, 64, 99), [harbor]: pos(0, 64, 50) };
export const compact = ["   #   ", "  ###  ", "#######", " ##### ", "  ###  ", " ## ## ", " #   # "];
export function cells(plan: string[], center: Pos, chars: string) {
    const result: Pos[] = [];
    plan.forEach((row, z) =>
        [...row].forEach((v, x) => {
            if (chars.includes(v)) result.push(add(center, x - (row.length >> 1), 0, z - (plan.length >> 1)));
        }),
    );
    return result;
}
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const blend = (a: number, b: number, t: number) => a + (b - a) * clamp(t) ** 2 * (3 - 2 * clamp(t));
function hash(x: number, z: number) {
    let h = Math.imul(x, 0x1f1f1f1f) ^ Math.imul(z, 0x6c8e9cf5);
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
    h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
    return h ^ (h >>> 16);
}
function noise(x: number, z: number, size: number) {
    const i = Math.floor(x / size),
        j = Math.floor(z / size),
        u = x / size - i,
        v = z / size - j;
    return (
        blend(blend(hash(i, j), hash(i + 1, j), u), blend(hash(i, j + 1), hash(i + 1, j + 1), u), v) / 2147483648
    );
}
export function path(x: number, z: number) {
    let distance = Infinity,
        y = 64;
    for (const route of routes)
        for (let i = 1; i < route.length; i++) {
            const [a, b, h] = route[i - 1],
                [c, d, k] = route[i],
                dx = c - a,
                dz = d - b;
            const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz));
            const r = Math.hypot(x - a - t * dx, z - b - t * dz);
            if (r < distance) {
                distance = r;
                y = Math.round(h + t * (k - h));
            }
        }
    return { distance, y };
}

type Column = { top: number; block: string; floor?: number; roof?: number; tree?: boolean };
export function column(id: string, x: number, z: number): Column {
    if (id === moon) {
        const r = Math.hypot(x - 256 * Math.round(x / 256), z);
        const rim = 11 * Math.exp(-(((r - 54) / 8) ** 2));
        const outside = 7 + 6 * noise(x, z, 27) + 5 * Math.sin(x * 0.039) * Math.cos(z * 0.048);
        const dust = noise(x, z, 8) + 0.18 * noise(x, z, 2);
        return {
            top: 64 + Math.round(rim + blend(0, outside, (r - 42) / 32)),
            block: dust > 0.46 ? "calcite" : dust < -0.4 ? "tuff" : "andesite",
        };
    }
    if (id === harbor && x < 175) {
        const edge = (x / 218) ** 2 + (z / 175) ** 2;
        if (edge > 1) return { top: 48, block: "sand" };
        const roost = Math.hypot(x + 112, z + 72),
            bay = Math.hypot(x - 112, z + 72);
        const road = Math.abs(x) < 5 || Math.abs(z + Math.min(72, Math.abs(x) * 0.64)) < 4;
        return {
            top: edge > 0.88 ? 63 : 64,
            block:
                edge > 0.88
                    ? "sand"
                    : roost < 31
                      ? "deepslate_tiles"
                      : bay < 65
                        ? "prismarine_bricks"
                        : road
                          ? "cut_sandstone"
                          : Math.abs(x) < 34 && Math.abs(z) < 58
                            ? "smooth_sandstone"
                            : "grass_block",
            tree: roost > 35 && bay > 68 && !road && Math.abs(x) > 36 && edge < 0.85,
        };
    }
    const rim = Math.min(x + 49696, 50303 - x, z + 39936, 40063 - z);
    const grain = noise(x, z, 42),
        fold = noise(x, z, 340);
    const ridge = 1 - Math.abs(Math.sin(x * 0.007 + z * 0.003 + fold * 2.5 + grain * 0.12));
    let h = 81 + ridge ** 2 * (88 + 72 * (0.5 + 0.5 * noise(x, z, 710))) + 16 * grain + 16 * fold;
    h = blend(54, h, (Math.abs(z - 320 - 110 * Math.sin(x * 0.004) - 84 * Math.sin(x * 0.011)) - 5) / 52);
    if (x > 675) {
        const north = -170 - 125 * Math.sin((x - 820) * 0.0015);
        const width = 100 + Math.min(370, Math.max(0, (x - 820) * 0.12));
        h = blend(h, blend(43, h, (Math.abs(z - north) - width + 8) / 56), (x - 675) / 100);
    }
    if (x > 140 && x < 465 && z > -126 && z < 240) {
        for (const [a, b, r, v] of [
            [224, 30, 50, 84],
            [356, -26, 43, 104],
            [423, 129, 40, 91],
            [251, 151, 34, 81],
        ]) {
            h = Math.max(h, blend(61, 61 + v, 1 - Math.hypot(x - a, (z - b) * 0.84) / r));
        }
    }
    let block = "",
        tree = true,
        floor = 0,
        roof = 0;
    if (x >= 168 && x <= 915 && z >= -310 && z <= 258) {
        const d = Math.max(Math.abs(x - 310) - 62, Math.abs(z - 65) - 53);
        const m = Math.hypot(x - 535, (z + 215) * 1.05),
            hollow = Math.hypot((x - 475) * 1.1, z - 190);
        const bay = Math.hypot(x - 820, z + 65),
            road = path(x, z);
        const cave = ((x - 475) / 32) ** 2 + ((z - 190) / 45) ** 2 < 1;
        const tunnel = x > 430 && z >= 110 && z <= 170 && road.distance < 4.5;
        h = blend(64, h, (d - 5) / 45);
        h = blend(104, h, (m - 34) / 40);
        h = blend(95, h, (hollow - 44) / 28);
        if (bay < 120) h = blend(blend(45, 64, (z + 86) / 20) + 8 * clamp((z + 49) / 32), h, (bay - 81) / 39);
        if (hollow > 45 && !tunnel) {
            const y = road.y + 8 * clamp((x - 780) / 28) * clamp((z + 49) / 32) * clamp((35 - z) / 25);
            h = blend(y, h, (road.distance - 4) / 18);
        }
        if (cave || tunnel) {
            floor = 66;
            roof = cave ? 84 + Math.trunc(4 * Math.sin(x * 0.1) * Math.cos(z * 0.1)) : 77;
            // Open the north end at trail height instead of cutting a dead-end tunnel.
            if (tunnel && z < 122) {
                h = 66;
                floor = roof = 0;
            } else h = Math.max(h, roof + 3);
        }
        tree = d > 3 && m > 35 && bay > 70 && road.distance > 7;
        block =
            m < 31
                ? m > 29
                    ? "polished_blackstone_bricks"
                    : "deepslate_tiles"
                : bay < 45 && z >= -66
                  ? Math.abs(x - 820) % 9 === 0
                      ? "prismarine_bricks"
                      : "smooth_sandstone"
                  : road.distance < 3
                    ? "cut_sandstone"
                    : d < 0
                      ? "smooth_sandstone"
                      : "";
    }
    const top = Math.round(blend(38, h, (rim - 32 - 22 * grain) / 108));
    if (!roof && top > 90 && tree && Math.abs(Math.sin(x * 0.029 + z * 0.008 + Math.sin(z * 0.033))) < 0.3) {
        const y = 85 + Math.trunc(18 * Math.sin(z * 0.011) + 8 * Math.cos(x * 0.027));
        if (y < top - 3) {
            roof = y;
            floor = y - 7 - Math.trunc(2 * Math.sin(z * 0.035));
        }
    }
    return {
        top,
        block: block || (top < 65 ? "sandstone" : top > 163 ? "stone" : "grass_block"),
        tree: tree && top > 64 && top < 150,
        roof,
        floor,
    };
}

export type Paint = (from: Pos, to: Pos, id: string) => void;
const lamp = ns + "parol_lantern";
const wool = ["red", "yellow", "cyan", "magenta", "lime", "orange"];
export function tile(id: string, x0: number, z0: number, paint: Paint) {
    if (![harbor, hills, moon].includes(id)) throw Error("Outside the island terrain");
    const box = (a: number, b: number, c: number, x: number, y: number, z: number, key: string) => {
        a = Math.max(a, x0);
        c = Math.max(c, z0);
        x = Math.min(x, x0 + 15);
        z = Math.min(z, z0 + 15);
        if (a <= x && b <= y && c <= z)
            paint(pos(a, b, c), pos(x, y, z), key.includes(":") ? key : "minecraft:" + key);
    };
    const put = (x: number, y: number, z: number, b: string) => box(x, y, z, x, y, z, b);
    const stone = id === moon ? "basalt" : "stone";
    box(x0, 36, z0, x0 + 15, 36, z0 + 15, "bedrock");
    box(x0, 37, z0, x0 + 15, 37, z0 + 15, stone);
    // Run-length encode flat land to minimize native block writes per tick.
    const trees: Pos[] = [];
    for (let z = z0; z < z0 + 16; z++) {
        const row = Array.from({ length: 16 }, (_, i) => column(id, x0 + i, z));
        for (let i = 0; i < 16; i++) {
            const { top, block, tree, roof, floor } = row[i],
                a = x0 + i;
            if (tree && i > 1 && i < 14 && z - z0 >= 2 && z - z0 < 14 && hash(a, z) % 39 === 0)
                trees.push(pos(a, top, z));
            while (
                i < 15 &&
                !tree &&
                !roof &&
                row[i + 1].top === top &&
                row[i + 1].block === block &&
                !row[i + 1].roof
            )
                i++;
            const x = x0 + i;
            box(a, 38, z, x, top - 1, z, stone);
            box(a, top, z, x, top, z, block);
            if (top < 62) box(a, top + 1, z, x, 62, z, "water");
            if (roof && floor) {
                box(a, floor, z, x, floor, z, hash(x, z) % 5 ? "moss_block" : "amethyst_block");
                box(a, floor + 1, z, x, roof - 1, z, "air");
                if (hash(x, z) % 27 === 0) put(x, roof, z, "sea_lantern");
            }
        }
    }
    if (id === moon) return;
    for (const { x, y, z } of trees) {
        box(x - 2, y + 5, z - 2, x + 2, y + 6, z + 2, "azalea_leaves");
        box(x - 1, y + 7, z - 1, x + 1, y + 7, z + 1, "azalea_leaves_flowered");
        box(x, y + 1, z, x, y + 5, z, "jungle_log");
    }
    function festival(cx: number, cz: number) {
        for (let i = 0; i < 6; i++) {
            const x = cx + (i % 2 ? 17 : -17),
                z = cz + (Math.floor(i / 2) - 1) * 18;
            box(x - 4, 65, z - 3, x + 4, 65, z + 3, "bamboo_planks");
            for (const sx of [-4, 4])
                for (const sz of [-3, 3]) box(x + sx, 66, z + sz, x + sx, 69, z + sz, "jungle_log");
            for (let j = -5; j <= 5; j++)
                box(x + j, 70, z - 4, x + j, 70, z + 4, j % 2 ? wool[i] + "_wool" : "white_wool");
            box(x - 3, 66, z + 2, x + 3, 66, z + 2, "barrel");
            put(x, 69, z + 3, lamp);
        }
        for (let z = cz - 27; z <= cz + 27; z += 18) {
            box(cx - 10, 72, z, cx + 10, 72, z, "oak_fence");
            for (const s of [-10, 10]) box(cx + s, 65, z, cx + s, 72, z, "jungle_log");
            for (let dx = -9; dx <= 9; dx += 3) {
                put(cx + dx, 71, z, wool[Math.abs(dx + z) % 6] + "_wool");
                put(cx + dx, 70, z, lamp);
            }
        }
        box(cx - 3, 65, cz - 3, cx + 3, 65, cz + 3, "prismarine_bricks");
        box(cx - 2, 65, cz - 2, cx + 2, 65, cz + 2, "water");
        box(cx, 65, cz, cx, 68, cz, "quartz_block");
        put(cx, 69, cz, lamp);
    }
    if (id === harbor) festival(0, 0);
    festival(310, 65);
    for (const p of cells(compact, stars[id], "#")) put(p.x, p.y, p.z, lamp);
    for (const route of routes)
        for (let i = 1; i < route.length; i++) {
            const [a, b, h] = route[i - 1],
                [x, z, y] = route[i],
                n = Math.ceil(Math.hypot(x - a, z - b) / 19);
            for (let k = 0; k < n; k++) {
                const dx = Math.round(a + ((x - a) * k) / n),
                    dz = Math.round(b + ((z - b) * k) / n),
                    dy = Math.round(h + ((y - h) * k) / n);
                if (dx < 378 || dx > 778 || dz > 110 || dz < -175) continue;
                const east = Math.abs(x - a) > Math.abs(z - b);
                for (const s of [-4, 4]) {
                    const u = dx + (east ? 0 : s),
                        v = dz + (east ? s : 0);
                    box(u, dy - 1, v, u, dy + 4, v, "mossy_cobblestone");
                    put(u, dy + 5, v, lamp);
                }
                box(
                    dx - (east ? 0 : 3),
                    dy + 5,
                    dz - (east ? 3 : 0),
                    dx + (east ? 0 : 3),
                    dy + 5,
                    dz + (east ? 3 : 0),
                    "jungle_log",
                );
            }
        }
    for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
            x = Math.round(535 + 31 * Math.cos(a)),
            z = Math.round(-215 + 31 * Math.sin(a));
        box(x, 105, z, x, 109, z, "purple_terracotta");
        put(x, 110, z, lamp);
    }
    for (let x = 783; x <= 805; x++) {
        const h = Math.round(Math.sqrt(121 - (x - 794) ** 2));
        box(x, 63 + h, -83, x, 67 + h, -80, "mossy_cobblestone");
        if (Math.abs(x - 794) > 9) box(x, 41, -83, x, 63 + h, -80, "stone");
    }
    for (const [x, y, z] of [
        [535, 104, -195],
        [820, 72, -15],
    ]) {
        box(x - 5, y, z - 5, x + 5, y, z + 5, "prismarine_bricks");
        for (const s of [-4, 4]) put(x + s, y + 1, z, lamp);
    }
}

export function crystals(slot: number) {
    return [0, 9, 18].map((z, i) => pos(slot * 128 + (i % 2 ? 4 : -4), 65 + Math.floor(z / 3), z));
}
export function interior(slot: number, paint: Paint) {
    const x = slot * 128;
    for (let z = -8; z <= 24; z++) {
        const y = 64 + Math.floor(Math.max(0, z) / 3),
            w = z % 5 === 0 ? 7 : 8;
        paint(pos(x - 9, 62, z), pos(x + 9, 84, z), ns + "stomach_tissue");
        if (z === -8 || z === 24) continue;
        paint(pos(x - w, y + 1, z), pos(x + w, y + 9, z), "minecraft:air");
        if (z % 5 === 0) {
            for (const s of [-1, 1])
                paint(pos(x + 7 * s, y + 1, z), pos(x + 7 * s, y + 9, z), "minecraft:bone_block");
            paint(pos(x - 6, y + 9, z), pos(x + 6, y + 9, z), "minecraft:bone_block");
        }
    }
}
