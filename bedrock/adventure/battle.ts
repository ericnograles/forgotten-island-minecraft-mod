import {
    Dimension,
    Entity,
    EntityDamageCause,
    EquipmentSlot,
    GameMode,
    Player,
    system,
    world,
} from "@minecraft/server";
import { add, coast, compact, cells, dist, gut, hills, moon, ns, Pos, pos, summit } from "./terrain.js";
import {
    beat,
    breakCrystal,
    dais,
    direction,
    exposed,
    Fight,
    fight,
    hit,
    inside,
    intersects,
    jaw,
    mouth,
    move,
    prizes,
    radius,
    scene,
    shielded,
    tick,
    Zone,
    zones,
} from "./encounter.js";
import {
    busy,
    chamber,
    dry,
    get,
    goHome,
    grant,
    held,
    hint,
    save,
    sound,
    spend,
    survival,
    travel,
} from "./world.js";
import { crystals } from "./terrain.js";

export const fights: Fight[] = [];
const actors = new Map<string, Entity>();
const parts = new Map<string, Entity[]>();
function clearParts(f: Fight) {
    for (const entity of parts.get(f.key) ?? []) if (entity?.isValid) entity.remove();
    parts.delete(f.key);
}
function body(f: Fight, d: Dimension, a: Pos, target: Pos) {
    if (!f.serpent || f.stage !== "combat") {
        clearParts(f);
        return;
    }
    const v = direction(a, target),
        size = f.phase === 1 ? 3 : 4;
    const regions = parts.get(f.key) ?? [];
    for (let i = 0; i < 9; i++) {
        // Client segment pivots are 12 model pixels apart. The root is offset
        // another 12 pixels behind the jaw. Use the same scale in both forms.
        const offset = ((12 + 12 + i * 12 + 6) * size) / 16;
        const at = add(a, -v.x * offset, Math.max(0, (10 * size) / 16 - 1.5), -v.z * offset);
        let region = regions[i];
        if (!d.isChunkLoaded(at)) {
            if (region?.isValid) region.remove();
            continue;
        }
        if (!region?.isValid) {
            region = regions[i] = d.spawnEntity(ns + "body_part", at);
            region.addTag(ns + f.key);
        } else region.teleport(at);
    }
    parts.set(f.key, regions);
}
const attacks = new Map<string, number>();
export const powers: Record<string, number> = {
    [ns + "crystal_sword"]: 6000,
    [ns + "sapphire_soul_sword"]: 1000,
    [ns + "phoenix_sword"]: 2600,
};
export function loadFights() {
    fights.length = 0;
    const keys = get("arenas", ["summit", "coast"]);
    for (const k of keys) {
        const f = get<Fight | undefined>("arena_" + k, undefined);
        if (f) fights.push(f);
    }
    if (!fights.some((f) => f.key === "summit")) fights.push(fight("summit", hills, summit, false, 0));
    if (!fights.some((f) => f.key === "coast")) fights.push(fight("coast", hills, coast, true, 1));
}
export const persist = (f: Fight) => save("arena_" + f.key, f);
export function trial(dim: string, center: Pos, serpent: boolean, direct = false) {
    const slot = get("next_arena", 2);
    save("next_arena", slot + 1);
    const f = fight("test" + slot, dim, center, serpent, slot, true, direct);
    fights.push(f);
    persist(f);
    save(
        "arenas",
        fights.map((v) => v.key),
    );
    return f;
}
export function egg(p: Player, block: Pos, key: string) {
    const serpent = key.includes("bakunawa"),
        d = p.dimension;
    if (p.getGameMode() !== GameMode.Creative || [gut, moon].includes(d.id)) return;
    const c = add(block, 0, 1, serpent ? 31 : 0);
    if (fights.some((f) => f.dim === d.id && dist(c, f.center) < radius(f) + (serpent ? 38 : 29)))
        return hint(p, "Another arena is too close.");
    try {
        const n = serpent ? 13 : 9;
        for (let i = -n; i <= n; i++)
            for (let j = serpent ? -39 : -9; j <= (serpent ? -23 : 9); j++) {
                const at = add(c, i, -1, j);
                if (serpent) {
                    for (let y = 0; y < 8; y++)
                        if (d.getBlock(add(at, 0, -y, 0))?.typeId !== "minecraft:water")
                            return hint(
                                p,
                                "Choose open water eight blocks deep, with a clear breach lane to the north.",
                            );
                } else if (!dry(d, at)) return hint(p, "Manang needs a level 19 × 19 roost.");
                if (d.getTopmostBlock(at)?.y !== at.y) return hint(p, "Clear the sky above the arena.");
            }
    } catch {
        return hint(p, "Move closer to the center and let the area load.");
    }
    trial(d.id, c, serpent, key.includes("phase_two") || key.includes("separated"));
    p.sendMessage("Test arena ready at " + c.x + ", " + c.z + ". Enter the arena to begin.");
}
const views = new Map<string, string>(),
    skipped = new Map<string, string>();
export function clearView(p: Player) {
    if (views.delete(p.id)) p.camera.clear();
}
export function skip(p: Player) {
    skipped.set(p.id, views.get(p.id) ?? "");
    clearView(p);
    p.onScreenDisplay.setTitle(" ", { fadeInDuration: 0, stayDuration: 1, fadeOutDuration: 0 });
}
export function mode(p: Player) {
    const k = "mode_" + p.id,
        n = (get(k, 0) + 1) % 3;
    save(k, n);
    clearView(p);
    hint(p, "Cinematics · " + ["Full", "Reduced", "Off"][n]);
}
export function show(p: Player, id: string, title: string, sub: string, at: Pos, look: Pos) {
    const m = get<number>("mode_" + p.id, 0);
    if (skipped.get(p.id) === id || m === 2) return false;
    if (views.get(p.id) !== id) {
        views.set(p.id, id);
        p.onScreenDisplay.setTitle(title, {
            subtitle: sub,
            fadeInDuration: 8,
            stayDuration: 50,
            fadeOutDuration: 12,
        });
    }
    if (!m) p.camera.setCamera("minecraft:free", { location: at, facingLocation: look });
    return true;
}
export function particle(d: Dimension, p: Pos, type = "minecraft:basic_flame_particle", viewer?: Player) {
    if (p.y < d.heightRange.min || p.y >= d.heightRange.max || !d.isChunkLoaded(p)) return;
    if (viewer) viewer.spawnParticle(type, p);
    else d.spawnParticle(type, p);
}
function draw(d: Dimension, f: Fight, z: Zone) {
    const t = beat(f),
        active = t >= z.when;
    if (t > z.until || t % (!active ? 4 : 2)) return;
    const fx = move(f).startsWith("Lightning")
        ? "minecraft:critical_hit_emitter"
        : "minecraft:basic_flame_particle";
    const r = z.kind === "ring" && !active ? 3 : z.r;
    const base = z.end ? Math.atan2(z.end.z - z.at.z, z.end.x - z.at.x) : 0;
    const count = z.kind === "line" ? 40 : 20;
    for (let i = 0; i < count; i++) {
        const u = i / count;
        const a = z.kind === "fan" ? base + (u - 0.5) * (f.serpent ? 0.35 : 1.39) : Math.PI * 2 * u;
        const size = z.kind === "line" ? 56 * u : r;
        const angle = z.kind === "line" ? base : a;
        const y = z.kind === "line" ? 0 : 0.25;
        particle(d, add(z.at, Math.cos(angle) * size, y, Math.sin(angle) * size), fx);
    }
    if ((move(f) === "Tentacles" && t >= 40) || (move(f) === "Lightning Strike" && t >= z.when - 6)) {
        for (let i = 0; i < 12; i++) particle(d, add(z.at, 0, i * 0.8, 0), fx);
    }
    if (["Fireballs", "Moon Rocks"].includes(move(f)) && t >= z.when - 30) {
        const u = (z.when - t) / 30,
            a = mouth(f);
        particle(d, add(z.at, (a.x - z.at.x) * u, 1 + 12 * Math.sin(Math.PI * u), (a.z - z.at.z) * u), fx);
    }
}
export function actor(f: Fight, d: Dimension) {
    let a = actors.get(f.key);
    const at = mouth(f),
        type = ns + (f.serpent ? "bakunawa_boss" : "manang_boss");
    if (!d.isChunkLoaded(at)) return;
    if (!a?.isValid) {
        a = d.getEntities({ type, tags: [ns + f.key] })[0] ?? d.spawnEntity(type, at);
        a.addTag(ns + f.key);
        actors.set(f.key, a);
    }
    if (f.phase === 2 && a.getComponent("variant")?.value !== 1) a.triggerEvent(ns + "second");
    const pose =
        f.stage === "defeat" && f.tick >= 130
            ? 2
            : jaw(f) || (f.stage === "combat" && move(f) === "Chomp" && beat(f) < 60)
              ? 1
              : 0;
    if (f.serpent && a.getComponent("mark_variant")?.value !== pose)
        a.triggerEvent(ns + ["idle", "bite", "split"][pose]);
    const bar = a.getComponent("health");
    if (bar) bar.setCurrentValue(Math.max(1, (bar.effectiveMax * f.hp) / f.max));
    const target = dist(at, f.aim) > 0.5 ? f.aim : add(at, 0, 0, 8);
    a.teleport(at, { rotation: { x: 0, y: (-Math.atan2(target.x - at.x, target.z - at.z) * 180) / Math.PI } });
    body(f, d, at, target);
    return a;
}
function removeActor(f: Fight) {
    const a = actors.get(f.key);
    if (a?.isValid) a.remove();
    actors.delete(f.key);
    clearParts(f);
}
function absorb(f: Fight, p: Player) {
    if (busy.has(p.id) || f.guests.includes(p.id) || !p.getComponent("health")?.currentValue) return;
    if (!f.guests.length) f.crystals = 0;
    f.guests.push(p.id);
    persist(f);
    const attempt = f.attempt,
        id = p.id;
    save("guest_" + id, { key: f.key, attempt });
    void travel(p, gut, pos(f.slot * 128, 65, -4), (d) => {
        if (f.stage !== "combat" || attempt !== f.attempt || !f.guests.includes(id))
            throw Error("The jaws have opened.");
        chamber(d, f.slot, f.crystals);
    }).then((ok) => {
        if (!ok && f.attempt === attempt) {
            f.guests = f.guests.filter((k) => k !== id);
            save("guest_" + id);
            persist(f);
        }
    });
}
export function guest(p: Player) {
    return fights.find((f) => f.guests.includes(p.id));
}
export function escape(p: Player) {
    const id = p.id;
    if (busy.has(id)) return;
    const marker = get<{ key: string; attempt: number } | undefined>("guest_" + id, undefined);
    const f = fights.find((a) => a.key === marker?.key);
    if (!f) {
        void goHome(p);
        return;
    }
    void travel(p, f.dim, add(f.center, 0, 0, 12)).then((ok) => {
        if (!ok) {
            if (p.isValid) void goHome(p);
            return;
        }
        save("guest_" + id);
        f.guests = f.guests.filter((v) => v !== id);
        persist(f);
    });
}
export function crystal(p: Player, point: Pos) {
    const f = guest(p);
    if (!f || p.dimension.id !== gut) return;
    const i = crystals(f.slot).findIndex((v) => v.y === point.y && dist(v, point) === 0);
    if (!breakCrystal(f, p.id, i)) return;
    p.dimension.setBlockType(point, "minecraft:air");
    sound(p, "weakpoint");
    persist(f);
    if (f.crystals === 7)
        for (const member of world.getAllPlayers()) if (f.guests.includes(member.id)) escape(member);
}
function blocked(p: Player, z: Zone) {
    const from = p.getHeadLocation(),
        a = z.at,
        n = Math.hypot(a.x - from.x, a.y - from.y, a.z - from.z);
    const v = direction(from, a),
        u = p.getViewDirection(),
        gear = p.getComponent("equippable");
    if (
        p.isSneaking &&
        v.x * u.x + v.z * u.z > 0.2 &&
        [EquipmentSlot.Mainhand, EquipmentSlot.Offhand].some(
            (slot) => gear?.getEquipment(slot)?.typeId === "minecraft:shield",
        )
    )
        return true;
    return (
        n > 1 &&
        !!p.dimension.getBlockFromRay(from, pos((a.x - from.x) / n, (a.y - from.y) / n, (a.z - from.z) / n), {
            maxDistance: n,
            includePassableBlocks: false,
            includeLiquidBlocks: false,
        })
    );
}
function attack(f: Fight, a: Entity, players: Player[]) {
    const m = move(f),
        t = beat(f);
    const danger = zones(f);
    if (t === 1 || t === 60)
        for (const p of players)
            sound(p, t === 1 ? "boss_warning" : m === "Shriek" ? "manang_shriek" : "boss_impact");
    for (const z of danger) {
        draw(a.dimension, f, z);
        for (const p of players) {
            if (f.struck.includes(p.id) || !intersects(f, z, p.location)) continue;
            if (m !== "Atomic Breath") f.struck.push(p.id);
            if (z.kind === "line" && blocked(p, z)) continue;
            const cause = m === "Holy Beam" ? EntityDamageCause.magic : EntityDamageCause.entityAttack;
            const dealt = p.applyDamage(z.damage, { cause, damagingEntity: a });
            if (!dealt || !p.isValid || !p.getComponent("health")?.currentValue) continue;
            if (m === "Chomp" && f.dim !== moon) absorb(f, p);
            else if (z.kind !== "line") {
                const v = direction(f.center, p.location);
                p.applyKnockback({ x: v.x * 0.7, z: v.z * 0.7 }, 0.25);
            }
        }
    }
    if (t % 5 === 0)
        for (const p of players) {
            const cue = shielded(f)
                ? "§eInvulnerable"
                : exposed(f)
                  ? "§aStrike now!"
                  : m === "Shriek" || m === "Lunar Tide"
                    ? "Jump!"
                    : "Move!";
            hint(p, m + " · " + cue + " §f" + Math.ceil(f.hp) + " / " + f.max);
        }
}
function finish(f: Fight, d: Dimension, players: Player[]) {
    const altar = dais(f);
    if (f.test) return;
    if (f.serpent && !get("exit", false) && d.isChunkLoaded(altar)) {
        for (const p of cells(compact, add(altar, 0, -1, 0), "#")) {
            if (!d.isChunkLoaded(p)) return;
            d.setBlockType(p, ns + "parol_lantern");
        }
        save("exit", true);
    }
    for (const p of players) {
        if (p.dimension.id !== f.dim || dist(p.location, altar) > 4 || Math.abs(p.location.y - altar.y) > 5)
            continue;
        for (const key of prizes(f, p.id)) {
            if (!grant(p, key)) {
                hint(p, "Free an inventory slot to collect your reward.");
                break;
            }
            f.claimed.push(p.id + "/" + key);
            persist(f);
            sound(p, "boss_release");
            p.sendMessage("Received " + key.replace(/_/g, " ") + ".");
        }
    }
}
export function battles(players: Player[]) {
    const watching = new Set<string>();
    for (const p of players)
        if (p.dimension.id === gut && !busy.has(p.id)) {
            const f = guest(p);
            if (
                !f ||
                f.stage !== "combat" ||
                f.crystals === 7 ||
                p.location.y < 40 ||
                Math.abs(p.location.x - f.slot * 128) > 12
            )
                escape(p);
            else if (system.currentTick % 10 === 0)
                hint(
                    p,
                    "Break the three Memory Crystals · " +
                        f.crystals.toString(2).replace(/0/g, "").length +
                        " / 3",
                );
        }
    for (const f of [...fights]) {
        const here = players.filter(
            (p) => p.dimension.id === f.dim && inside(f, p.location) && p.getGameMode() !== GameMode.Spectator,
        );
        const guests = players.filter(
            (p) => f.guests.includes(p.id) && (p.dimension.id === gut || busy.has(p.id)),
        );
        const fighters = here.filter(survival);
        const before = f.stage;
        tick(
            f,
            [...here, ...guests].map((p) => p.id),
            fighters.map((p) => p.location),
            players.length > 0,
        );
        if (before !== f.stage || (f.stage !== "ready" && f.stage !== "complete" && system.currentTick % 20 === 0))
            persist(f);
        if (f.stage === "ready" || f.stage === "complete") {
            removeActor(f);
            if (f.test && (f.stage === "complete" || before !== "ready")) {
                fights.splice(fights.indexOf(f), 1);
                save("arena_" + f.key);
                save(
                    "arenas",
                    fights.map((v) => v.key),
                );
            } else if (f.stage === "complete" && system.currentTick % 10 === 0)
                finish(f, world.getDimension(f.dim), players);
            if (before === "defeat")
                for (const p of here)
                    p.sendMessage(
                        f.dim === moon
                            ? "The Moon is free! Use /island:home."
                            : f.test
                              ? "Test complete."
                              : "Find your personal reward on the south dais at " +
                                dais(f).x +
                                ", " +
                                dais(f).z +
                                ".",
                    );
            continue;
        }
        if (!here.length) {
            clearParts(f);
            continue;
        }
        const a = actor(f, here[0].dimension);
        if (!a) continue;
        if (f.dim === moon && scene(f) && system.currentTick % 2 === 0) {
            const y = f.stage === "defeat" ? f.tick * 0.12 : Math.max(0, 12 - f.tick * 0.1);
            for (const p of here) particle(p.dimension, add(a.location, 0, 2 + y, 2.5), ns + "moon_disc", p);
        }
        if (scene(f))
            for (const p of here) {
                if (jaw(f)) {
                    hint(p, "Strike the lowered jaw to free the Moon!");
                    continue;
                }
                watching.add(p.id);
                const name = f.serpent ? "Bakunawa" : "Manang";
                const title =
                    f.stage === "defeat"
                        ? f.dim === moon
                            ? "The Moon is free"
                            : name + " defeated"
                        : f.stage === "transform"
                          ? "The storm awakens"
                          : f.dim === moon
                            ? "Devourer of Moons"
                            : name;
                if (f.tick === 1)
                    sound(
                        p,
                        f.stage === "defeat" ? "boss_release" : f.serpent ? "bakunawa_roar" : "manang_shriek",
                    );
                const at = add(f.center, Math.sin(f.tick / 60) * 10, 6, 15);
                show(p, f.key + f.attempt + f.stage, title, "/island:skip", at, add(a.location, 0, 2, 0));
            }
        if (f.stage === "combat" && fighters.length) attack(f, a, fighters);
    }
    for (const p of players) if (!watching.has(p.id) && views.get(p.id)?.startsWith("rise") !== true) clearView(p);
}
export function hurt(e: import("@minecraft/server").EntityHurtBeforeEvent) {
    const target = e.hurtEntity,
        src = e.damageSource.damagingEntity;
    if (
        target.typeId.startsWith(ns + "resident_") ||
        target.typeId === ns + "rocket" ||
        target.typeId === ns + "moonrise"
    ) {
        e.cancel = true;
        return;
    }
    if (
        target instanceof Player &&
        fights.some((f) => f.dim === target.dimension.id && inside(f, target.location) && scene(f))
    ) {
        e.cancel = true;
        return;
    }
    const boss = [ns + "manang_boss", ns + "bakunawa_boss", ns + "body_part"].includes(target.typeId);
    if (boss) e.cancel = true;
    if (!(src instanceof Player)) return;
    const item = held(src)?.typeId ?? "",
        power = e.damageSource.cause === EntityDamageCause.entityAttack ? powers[item] : undefined;
    if (!boss) {
        if (power) e.damage = power;
        return;
    }
    const f = fights.find((v) => target.hasTag(ns + v.key));
    if (
        !f ||
        !survival(src) ||
        src.dimension.id !== f.dim ||
        !inside(f, src.location) ||
        !f.members.includes(src.id)
    )
        return;
    const raw = power ?? e.damage,
        key = f.key + "_" + src.id;
    if ((attacks.get(key) ?? -10) + 10 > system.currentTick) return;
    attacks.set(key, system.currentTick);
    system.run(() => {
        if (!src.isValid || !target.isValid || !hit(f, raw)) return;
        if (power && held(src)?.typeId === item) spend(src, 1, true);
        sound(src, "weakpoint");
        persist(f);
    });
}
export function cleanupActor(e: Entity) {
    if (!e.isValid) return;
    if (e.typeId === ns + "body_part") {
        if (![...parts.values()].some((group) => group.some((part) => part?.id === e.id))) e.remove();
        return;
    }
    if ([ns + "manang_boss", ns + "bakunawa_boss"].includes(e.typeId)) {
        const f = fights.find((v) => e.hasTag(ns + v.key));
        if (
            !f ||
            ["ready", "complete"].includes(f.stage) ||
            (actors.get(f.key)?.isValid && actors.get(f.key)?.id !== e.id)
        )
            e.remove();
    }
}
