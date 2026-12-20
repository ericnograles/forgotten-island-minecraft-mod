import { Dimension, Entity, EntityDamageCause, EquipmentSlot, Player, system, world } from "@minecraft/server";
import { add, dist, gut, ns, Pos } from "./terrain.js";
import { get, held, hint, save, sound, spend } from "./world.js";
import { particle, powers } from "./battle.js";

type Egg = { dim: string; at: Pos; owner: string; seconds: number };
const shell = ns + "bakunawa_egg_";
export function incubate(p: Player, at: Pos) {
    const d = p.dimension;
    if (![0, 1, 2].every((y) => d.getBlock(add(at, 0, y, 0))?.isAir)) return hint(p, "Leave room above the egg.");
    const eggs = get<Egg[]>("eggs", []);
    if (eggs.length >= 128) return hint(p, "Wait for the other eggs to hatch.");
    d.setBlockType(at, shell + 0);
    eggs.push({ dim: d.id, at, owner: p.id, seconds: 0 });
    save("eggs", eggs);
    spend(p);
}
export function brood(players: Player[]) {
    const eggs = get<Egg[]>("eggs", []),
        pending: Egg[] = [];
    for (const egg of eggs) {
        const { at, owner, dim } = egg,
            d = world.getDimension(dim);
        if (!d.isChunkLoaded(at)) {
            pending.push(egg);
            continue;
        }
        const block = d.getBlock(at);
        if (!block?.typeId.startsWith(shell)) continue;
        if (egg.seconds < 60 && ++egg.seconds % 15 === 0) block.setType(shell + Math.min(3, egg.seconds / 15));
        const p = players.find((v) => v.id === owner && v.dimension.id === dim);
        if (egg.seconds < 60 || !p || ![1, 2].every((y) => d.getBlock(add(at, 0, y, 0))?.isAir)) {
            pending.push(egg);
            continue;
        }
        const baby = d.spawnEntity(ns + "bakunawa", add(at, 0.5, 0.1, 0.5));
        if (!baby.getComponent("tameable")?.tame(p)) {
            baby.remove();
            pending.push(egg);
            continue;
        }
        baby.triggerEvent(ns + "bond");
        baby.triggerEvent(ns + "hatch");
        baby.setDynamicProperty(ns + "age", 0);
        block.setType("minecraft:air");
        sound(p, "bakunawa_call");
    }
    if (eggs.length) save("eggs", pending);
    for (const dim of new Set(players.map((p) => p.dimension.id))) {
        for (const pet of world.getDimension(dim).getEntities({ type: ns + "bakunawa" })) grow(pet, 1);
    }
}
export function grow(pet: Entity, by: number) {
    const age = pet.getDynamicProperty(ns + "age");
    if (typeof age !== "number") return;
    if (age + by >= 1200) {
        pet.setDynamicProperty(ns + "age", undefined);
        pet.triggerEvent(ns + "grow");
    } else pet.setDynamicProperty(ns + "age", age + by);
}
const crouching = new Set<string>(),
    jumping = new Set<string>(),
    gliding = new Map<string, number>();
const reveal = new Map<string, number>();
function enemies(d: Dimension, at: Pos, r: number) {
    return d
        .getEntities({ location: at, maxDistance: r, families: ["monster"] })
        .filter((e) => !e.typeId.startsWith(ns) && !e.getComponent("tameable")?.isTamed);
}
function cast(p: Player, key: string) {
    const prop = "spell_" + p.id + key,
        now = world.getAbsoluteTime();
    if (get(prop, 0) > now) return hint(p, "Recharging…");
    const d = p.dimension,
        at = p.location;
    const flame = key === ns + "phoenix_sword",
        soul = key === ns + "sapphire_soul_sword";
    save(prop, now + (flame ? 100 : soul ? 300 : 200));
    if (soul) reveal.set(p.id, system.currentTick + 160);
    else if (flame) {
        const v = p.getViewDirection(),
            a = p.getHeadLocation();
        let n = 0;
        const task = system.runInterval(() => {
            const point = add(a, v.x * n, v.y * n, v.z * n);
            if (!p.isValid || n++ > 40 || !d.isChunkLoaded(point) || !d.getBlock(point)?.isAir) {
                system.clearRun(task);
                return;
            }
            particle(d, point);
            const targets = enemies(d, point, 1.6);
            if (!targets.length) return;
            for (const e of targets) {
                e.setOnFire(6);
                e.applyDamage(14, { cause: EntityDamageCause.magic, damagingEntity: p });
            }
            system.clearRun(task);
        });
    } else
        for (const e of enemies(d, at, 6)) {
            e.setOnFire(6);
            e.addEffect("poison", 100, { amplifier: 1 });
        }
    sound(p, "weakpoint");
}
export function boost(p: Player) {
    if (!gliding.has(p.id) || held(p)?.typeId !== "minecraft:firework_rocket") return;
    const v = p.getViewDirection();
    p.applyImpulse({ x: v.x * 1.1, y: Math.max(0.3, v.y), z: v.z * 1.1 });
    spend(p);
}
export const flying = (p: Player) => gliding.has(p.id);
export function gear(p: Player) {
    const key = held(p)?.typeId ?? "",
        id = p.id;
    if (p.isSneaking && !crouching.has(id) && powers[key] && p.dimension.id !== gut) cast(p, key);
    if (p.isSneaking) crouching.add(id);
    else crouching.delete(id);
    if ((reveal.get(id) ?? 0) > system.currentTick && system.currentTick % 5 === 0) {
        const list = enemies(p.dimension, p.location, 32).sort(
            (a, b) => dist(a.location, p.location) - dist(b.location, p.location),
        );
        for (const e of list.slice(0, 32)) p.spawnParticle("minecraft:critical_hit_emitter", e.getHeadLocation());
        if (list.length) {
            const { x, z } = list[0].location;
            hint(p, list.length + " enemies · nearest at " + Math.floor(x) + ", " + Math.floor(z));
        }
    }
    const bag = p.getComponent("equippable"),
        w = bag?.getEquipment(EquipmentSlot.Chest),
        life = w?.getComponent("durability");
    const pressed = p.isJumping && !jumping.has(id);
    if (p.isJumping) jumping.add(id);
    else jumping.delete(id);
    if (
        !w ||
        !life ||
        w.typeId !== ns + "manang_wings" ||
        life.damage >= 647 ||
        p.isOnGround ||
        p.isInWater ||
        p.isSneaking ||
        p.dimension.id === gut
    ) {
        gliding.delete(id);
        return;
    }
    if (pressed && p.getVelocity().y < 0) gliding.set(id, 0);
    if (!gliding.has(id)) return;
    const t = gliding.get(id)! + 1;
    gliding.set(id, t);
    const v = p.getViewDirection(),
        u = p.getVelocity();
    p.addEffect("slow_falling", 10, { showParticles: false });
    p.applyImpulse({
        x: v.x * 0.07 - u.x * 0.06,
        y: Math.min(0.05, Math.max(0, v.y * 0.035)),
        z: v.z * 0.07 - u.z * 0.06,
    });
    if (t % 20 === 0) {
        life.damage++;
        bag?.setEquipment(EquipmentSlot.Chest, w);
        if (life.damage === 647) hint(p, "Repair Manang Wings with a phantom membrane.");
    }
}
