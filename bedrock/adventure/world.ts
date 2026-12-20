import {
    BlockVolume,
    Dimension,
    EquipmentSlot,
    GameMode,
    ItemStack,
    Player,
    system,
    world,
} from "@minecraft/server";
import {
    add,
    crystals,
    dock,
    gut,
    harbor,
    hills,
    home,
    interior,
    market,
    moon,
    ns,
    Pos,
    pos,
    tile,
} from "./terrain.js";

export const get = <T>(key: string, fallback: T): T => {
    const value = world.getDynamicProperty(ns + key);
    return typeof value === "string" ? JSON.parse(value) : fallback;
};
export const save = (key: string, value?: unknown) => world.setDynamicProperty(ns + key, JSON.stringify(value));
export const held = (p: Player) => p.getComponent("equippable")?.getEquipment(EquipmentSlot.Mainhand);
export const survival = (p: Player) => [GameMode.Survival, GameMode.Adventure].includes(p.getGameMode());
export function spend(p: Player, count = 1, wear = false) {
    if (!survival(p)) return;
    const item = held(p);
    if (!item) return;
    const durability = item.getComponent("durability");
    let keep = false;
    if (wear && durability) {
        if (durability.damage + count < durability.maxDurability) {
            durability.damage += count;
            keep = true;
        }
    } else if (item.amount > count) {
        item.amount -= count;
        keep = true;
    }
    p.getComponent("equippable")?.setEquipment(EquipmentSlot.Mainhand, keep ? item : undefined);
}
export function grant(p: Player, key: string) {
    const inventory = p.getComponent("inventory")?.container;
    return !!inventory && !inventory.addItem(new ItemStack(ns + key));
}
export const hint = (p: Player, text: string) => p.onScreenDisplay.setActionBar(text);
export const sound = (p: Player, id: string) => p.playSound("forgottenisland." + id);
export function paint(d: Dimension) {
    return (a: Pos, b: Pos, key: string) => {
        if (a.x === b.x && a.y === b.y && a.z === b.z) d.setBlockType(a, key);
        else d.fillBlocks(new BlockVolume(a, b), key);
    };
}
const origin = (n: number) => Math.floor(n / 16) * 16;
// Pack a 32 x 32 chunk region in one property. A tile is marked only after
// the entire native write succeeds. Never rebuild a player's edited tile.
function generate(d: Dimension, x: number, z: number) {
    const key = ns + "tiles_" + d.id.slice(ns.length) + "_" + Math.floor(x / 512) + "_" + Math.floor(z / 512);
    const i = ((x >> 4) & 31) + ((z >> 4) & 31) * 32;
    const flags = String(world.getDynamicProperty(key) ?? "");
    if (flags[i] === "1" || !d.isChunkLoaded(pos(x, 64, z))) return false;
    tile(d.id, x, z, paint(d));
    world.setDynamicProperty(key, flags.padEnd(i, "0").slice(0, i) + "1" + flags.slice(i + 1));
    return true;
}
const offsets: [number, number][] = [];
for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) offsets.push([i * 16, j * 16]);
offsets.sort(([x, z], [a, b]) => x * x + z * z - a * a - b * b);
let cursor = 0;
export function stream(players: Player[]) {
    let budget = 3;
    const visitors = players.filter((p) => [harbor, hills, moon].includes(p.dimension.id));
    if (!visitors.length) return;
    for (let i = 0; i < visitors.length && budget; i++) {
        const p = visitors[cursor++ % visitors.length],
            d = p.dimension,
            { x, z } = p.location;
        for (const [a, b] of offsets) {
            if (generate(d, origin(x) + a, origin(z) + b) && !--budget) break;
        }
    }
}

// Serialize reservations. A busy server can have very little ticking-area
// capacity. Keep the destination loaded until the actual teleport finishes.
let previous = Promise.resolve();
export function stage(id: string, at: Pos, action: (d: Dimension) => void | Promise<void>, radius = 1) {
    if (id === gut) at = pos(at.x, 65, 0);
    const job = previous.then(async () => {
        const d = world.getDimension(id),
            manager = world.tickingAreaManager;
        const name = "forgottenisland_arrival",
            x = origin(at.x),
            z = origin(at.z),
            s = 16 * radius;
        const options = { dimension: d, from: pos(x - s, 64, z - s), to: pos(x + s + 15, 64, z + s + 15) };
        if (manager.hasTickingArea(name)) manager.removeTickingArea(name);
        if (!manager.hasCapacity(options)) throw Error("Destination cannot load yet. Free some ticking areas.");
        try {
            await manager.createTickingArea(name, options);
            if ([harbor, hills, moon].includes(id)) {
                for (const [a, b] of offsets) {
                    if (Math.max(Math.abs(a), Math.abs(b)) > s) continue;
                    if (generate(d, x + a, z + b)) await system.waitTicks(1);
                }
            }
            await action(d);
        } finally {
            if (manager.hasTickingArea(name)) manager.removeTickingArea(name);
        }
    });
    previous = job.catch(() => {});
    return job;
}
export function chamber(d: Dimension, slot: number, bits: number) {
    if (!get("chamber_" + slot, false)) {
        interior(slot, paint(d));
        save("chamber_" + slot, true);
    }
    crystals(slot).forEach((p, i) =>
        d.setBlockType(p, bits & (1 << i) ? "minecraft:air" : ns + "stomach_crystal"),
    );
}
export function dry(d: Dimension, p: Pos) {
    const b = d.getBlock(p);
    if (
        !b ||
        b.isAir ||
        b.isLiquid ||
        b.isWaterlogged ||
        /magma|cactus|fire|campfire|powder_snow|portal|pointed_dripstone/.test(b.typeId)
    )
        return false;
    return !!d.getBlockFromRay(add(p, 0.5, 1.05, 0.5), pos(0, -1, 0), {
        maxDistance: 1,
        includePassableBlocks: false,
    });
}
export function landing(d: Dimension, at: Pos): Pos | undefined {
    const { min, max } = d.heightRange;
    for (let r = 0; r <= 7; r++)
        for (let x = -r; x <= r; x++)
            for (let z = -r; z <= r; z++) {
                if (Math.max(Math.abs(x), Math.abs(z)) !== r) continue;
                for (const y of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
                    const a = pos(Math.floor(at.x) + x, Math.floor(at.y) + y, Math.floor(at.z) + z);
                    if (
                        a.y <= min ||
                        a.y >= max - 1 ||
                        !d.getBlock(a)?.isAir ||
                        !d.getBlock(add(a, 0, 1, 0))?.isAir
                    )
                        continue;
                    if (dry(d, add(a, 0, -1, 0))) return add(a, 0.5, 0, 0.5);
                }
            }
}
export const busy = new Set<string>();
export function arrive(p: Player, d: Dimension, at: Pos) {
    const spot = landing(d, at);
    if (!spot) throw Error("No safe landing here.");
    p.teleport(spot, { dimension: d, rotation: { x: 0, y: 180 } });
    p.addEffect("resistance", 80, { amplifier: 4, showParticles: false });
    p.setDynamicProperty(ns + "portal", world.getAbsoluteTime() + 100);
}
export function travel(p: Player, id: string, at: Pos, prepare?: (d: Dimension) => void) {
    const key = p.id,
        source = p.dimension.id;
    if (busy.has(key)) return Promise.resolve(false);
    busy.add(key);
    hint(p, "Lighting the way…");
    return stage(id, at, (d) => {
        if (!p.isValid || p.dimension.id !== source || !p.getComponent("health")?.currentValue)
            throw Error("Travel interrupted.");
        prepare?.(d);
        const dest =
            id === home && at.y === 32767
                ? add(d.getTopmostBlock(at)?.location ?? pos(at.x, 63, at.z), 0, 1, 0)
                : at;
        arrive(p, d, dest);
        sound(p, "boss_release");
    })
        .then(
            () => true,
            (e) => {
                if (p.isValid) p.sendMessage(String(e));
                return false;
            },
        )
        .finally(() => busy.delete(key));
}
export async function goHome(p: Player) {
    if (busy.has(p.id)) return;
    const link = get<Pos | undefined>("link_" + p.id, undefined);
    if (link && (await travel(p, home, link))) return;
    if (!p.isValid) return;
    const spawn = world.getDefaultSpawnLocation();
    await travel(p, home, pos(spawn.x, 32767, spawn.z));
}
export function district(p: Player, id: string) {
    if (![harbor, hills].includes(p.dimension.id)) return hint(p, "Enter the island through a star first.");
    void travel(p, id, id === harbor ? dock : market);
}
export function recover(p: Player) {
    const id = p.dimension.id;
    if (id === gut) return;
    if (id === hills || id === harbor) district(p, id);
    else if (id === moon) void goHome(p);
}
