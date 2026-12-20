import { Entity, Player, system, world } from "@minecraft/server";
import { add, gut, moon, ns, Pos } from "./terrain.js";
import { basin } from "./encounter.js";
import { clearView, fights, guest, particle, persist, show, trial } from "./battle.js";
import { busy, get, grant, held, hint, landing, save, sound, spend, stage } from "./world.js";

type Flight = { p: Player; ship: Entity; ticks: number; waiting: boolean; center?: Pos; down?: number };
const flights = new Map<string, Flight>();
const rises = new Map<string, number>();
const visions = new Map<string, Entity>();
function endVision(id: string) {
    const e = visions.get(id);
    if (e?.isValid) e.remove();
    visions.delete(id);
    rises.delete(id);
}
const rocket = ns + "moon_rocket";
export function killed(p: Player, attacker?: Entity) {
    const f = guest(p);
    if (f) {
        f.guests = f.guests.filter((k) => k !== p.id);
        persist(f);
    }
    save("guest_" + p.id);
    if (
        attacker?.typeId === ns + "bakunawa_boss" &&
        fights.some((a) => a.stage === "combat" && attacker.hasTag(ns + a.key))
    ) {
        save("pursuit_" + p.id, true);
        save("reveal_" + p.id, true);
    }
    cancel(p.id);
    clearView(p);
}
export function replace(p: Player) {
    if (!get("pursuit_" + p.id, false)) return hint(p, "Only Bakunawa's victims can follow it to the Moon.");
    if (flights.has(p.id)) return;
    const bag = p.getComponent("inventory")?.container;
    if (!bag) return;
    for (let i = 0; i < bag.size; i++)
        if (bag.getItem(i)?.typeId === rocket) return hint(p, "Your rocket is already aboard.");
    p.sendMessage(
        grant(p, "moon_rocket")
            ? "Use your Moon Rocket under open sky. Stay aboard through landing."
            : "Free a slot, then use /island:rocket.",
    );
}
export function respawn(p: Player) {
    if (get("inflight_" + p.id, false)) {
        protect(p);
        save("inflight_" + p.id);
    }
    if (get("reveal_" + p.id, false)) {
        save("reveal_" + p.id);
        rises.set(p.id, system.currentTick);
        sound(p, "moon_devour");
        replace(p);
    }
}
function mount(p: Player, at: Pos) {
    const ship = p.dimension.spawnEntity(ns + "rocket", at);
    if (!ship.getComponent("rideable")?.addRider(p)) {
        ship.remove();
        throw Error("Dismount before boarding.");
    }
    return ship;
}
export function launch(p: Player) {
    if (busy.has(p.id) || flights.has(p.id) || held(p)?.typeId !== rocket || p.dimension.id === gut) return;
    if (!get("pursuit_" + p.id, false)) return hint(p, "Bakunawa has not called you to the Moon.");
    const d = p.dimension,
        a = p.location;
    if (a.y > d.heightRange.max - 84 || (d.getTopmostBlock(a)?.y ?? -64) >= Math.floor(a.y) || p.isInWater)
        return hint(p, "Launch from dry ground under a clear sky.");
    try {
        const ship = mount(p, a);
        cancelRise(p);
        flights.set(p.id, { p, ship, ticks: 0, waiting: false });
        busy.add(p.id);
        save("inflight_" + p.id, true);
        spend(p);
        sound(p, "boss_release");
    } catch (e) {
        p.sendMessage(String(e));
    }
}
function cancelRise(p: Player) {
    if (rises.has(p.id)) {
        endVision(p.id);
        clearView(p);
    }
}
function protect(p: Player) {
    p.addEffect("slow_falling", 300, { showParticles: false });
    p.addEffect("resistance", 120, { amplifier: 4, showParticles: false });
}
export function cancel(id: string) {
    endVision(id);
    const f = flights.get(id);
    if (!f) return;
    flights.delete(id);
    busy.delete(id);
    if (f.ship.isValid) f.ship.remove();
    if (f.p.isValid) {
        protect(f.p);
        save("inflight_" + id);
        if (get("pursuit_" + id, false)) hint(f.p, "Flight interrupted · /island:rocket to retry");
    }
}
export function orphan(e: Entity) {
    if (e.isValid && e.typeId === ns + "moonrise" && ![...visions.values()].some((a) => a.id === e.id)) e.remove();
    if (e.isValid && e.typeId === ns + "rocket" && ![...flights.values()].some((f) => f.ship.id === e.id))
        e.remove();
}
function aboard(f: Flight) {
    return (
        f.p.isValid &&
        f.ship.isValid &&
        f.ship
            .getComponent("rideable")
            ?.getRiders()
            .some((r) => r.id === f.p.id)
    );
}
function approach(f: Flight) {
    const occupied = fights.filter((a) => a.dim === moon).map((a) => a.center.x);
    for (const other of flights.values()) if (other.center) occupied.push(other.center.x);
    for (const p of world.getDimension(moon).getPlayers()) occupied.push(p.location.x);
    const c = (f.center = basin(occupied)),
        p = f.p,
        id = p.id;
    f.waiting = true;
    void stage(
        moon,
        c,
        async (d) => {
            if (flights.get(id) !== f || !aboard(f)) throw Error("Flight interrupted.");
            const feet = landing(d, add(c, 0, 0, 8));
            if (!feet) throw Error("The basin is obstructed.");
            const at = add(feet, 0, 24, 0);
            f.ship.getComponent("rideable")?.ejectRiders();
            f.ship.remove();
            protect(p);
            p.teleport(at, { dimension: d, rotation: { x: 0, y: 180 } });
            // Dimension changes finish dismounting on the following server tick.
            await system.waitTicks(4);
            if (flights.get(id) !== f || !p.isValid || p.dimension.id !== moon)
                throw Error("Lunar transfer interrupted.");
            p.clearVelocity();
            f.ship = mount(p, p.location);
            f.down = feet.y;
            f.waiting = false;
            // Keep the landing pad loaded until the passenger has crossed over.
            await system.waitTicks(6);
        },
        2,
    ).catch((e) => {
        if (flights.get(id) === f) {
            if (p.isValid) p.sendMessage(String(e));
            cancel(id);
        }
    });
}
export function pursuit(players: Player[]) {
    for (const p of players) {
        const start = rises.get(p.id);
        if (start === undefined) continue;
        const elapsed = system.currentTick - start;
        if (elapsed >= 100) {
            cancelRise(p);
            continue;
        }
        const a = p.location;
        if (
            !show(
                p,
                "rise" + start,
                "Moon Pursuit",
                "Follow Bakunawa into the sky",
                add(a, 3, 2, 5),
                add(a, 0, 4 + elapsed * 0.2, -8),
            )
        ) {
            cancelRise(p);
            continue;
        }
        const at = add(a, 0, 2 + elapsed * 0.2, -7);
        if (at.y < p.dimension.heightRange.max - 2 && p.dimension.isChunkLoaded(at)) {
            let vision = visions.get(p.id);
            if (!vision?.isValid) {
                vision = p.dimension.spawnEntity(ns + "moonrise", at);
                visions.set(p.id, vision);
            }
            vision.teleport(at, { dimension: p.dimension, rotation: { x: -54, y: 38 + elapsed } });
        }
        if (elapsed % 2 === 0) particle(p.dimension, add(a, 0, 12 + elapsed * 0.12, -10), ns + "moon_disc", p);
        for (let i = -5; i <= 5; i++) {
            const u = i * 0.65;
            particle(
                p.dimension,
                add(a, u, 3 + elapsed * 0.2 + Math.cos(u), -7),
                "minecraft:critical_hit_emitter",
            );
        }
    }
    for (const [id, f] of flights) {
        if (f.waiting) continue;
        if (!aboard(f)) {
            cancel(id);
            continue;
        }
        const { p, ship } = f,
            a = ship.location;
        if (++f.ticks % 5 === 0) {
            hint(p, f.down === undefined ? "Moon Rocket · Climbing to orbit" : "Lunar approach · Stay aboard");
            particle(ship.dimension, add(a, 0, -0.6, 0));
        }
        if (f.down !== undefined) {
            ship.clearVelocity();
            ship.applyImpulse({ x: 0, y: -Math.min(0.44, Math.max(0, a.y - f.down)), z: 0 });
            if (a.y <= f.down + 0.04 && f.center) {
                trial(moon, f.center, true);
                save("pursuit_" + id);
                cancel(id);
                p.sendMessage("Strike the lowered jaw to save the Moon. Use /island:home to return.");
            }
        } else if (f.ticks < 105) {
            // Move the actual mount so Bedrock keeps the seat synchronized.
            ship.clearVelocity();
            ship.applyImpulse({ x: 0, y: Math.min(0.95, f.ticks * 0.016), z: 0 });
        } else {
            ship.clearVelocity();
            approach(f);
        }
    }
}
