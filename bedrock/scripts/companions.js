import { roster } from "./roster.js";

/** @typedef {import("@minecraft/server").Entity} Entity */
/** @typedef {import("@minecraft/server").Player} Player */
const prefix = "forgotten_island:";
const whistle = prefix + "friendship_whistle";

/** @param {string} typeId */
export function species(typeId) {
    if (!typeId.startsWith(prefix)) return undefined;
    const id = typeId.slice(prefix.length);
    return Object.prototype.hasOwnProperty.call(roster, id) ? /** @type {keyof typeof roster} */ (id) : undefined;
}

/** @type {Record<keyof typeof roster, [string, number, number]>} */
export const powers = {
    bakunawa: ["resistance", 200, 0], raww: ["speed", 160, 0],
    manang: ["slow_falling", 160, 0], sarimanok: ["slow_falling", 240, 0],
    datu: ["resistance", 200, 1], duwende: ["regeneration", 100, 0],
    bungi: ["jump_boost", 160, 0], batiba: ["night_vision", 300, 0],
    mermahn: ["water_breathing", 400, 0], zippy: ["haste", 200, 0],
    tikbalang: ["speed", 160, 0], sarangay: ["absorption", 200, 1],
    flamingchef: ["fire_resistance", 200, 0]
};

/** @param {Entity} target @param {keyof typeof roster} id */
function help(target, id) {
    const [effect, duration, amplifier] = powers[id];
    if (id === "flamingchef") target.extinguishFire();
    if (id === "zippy") {
        target.removeEffect("poison");
        target.removeEffect("hunger");
    }
    target.addEffect(effect, duration, { amplifier });
}

/** @param {Player} player @param {Entity} pet @param {keyof typeof roster} id @param {number} tick */
function ability(player, pet, id, tick) {
    const remaining = Number(pet.getDynamicProperty(prefix + "ready") ?? 0) - tick;
    if (remaining > 0) return "Ready in " + Math.ceil(remaining / 20) + "s";
    pet.setDynamicProperty(prefix + "ready", tick + 240);
    help(player, id);
    help(pet, id);
    const center = pet.location;
    for (const friend of pet.dimension.getEntities({ location: center, maxDistance: 8, families: ["forgottenisland_companion"] })) {
        if (friend.id !== pet.id && friend.getComponent("tameable")?.tamedToPlayerId === player.id) help(friend, id);
    }
    for (const mob of pet.dimension.getEntities({ location: center, maxDistance: 8, families: ["monster"] })) {
        if (mob.typeId === "minecraft:player" || mob.getComponent("tameable")?.isTamed) continue;
        if (id === "manang") mob.addEffect("weakness", 120);
        if (id === "tikbalang") mob.addEffect("slowness", 120, { amplifier: 1 });
        if (id === "bakunawa" || id === "bungi" || id === "sarimanok") {
            const dx = mob.location.x - center.x, dz = mob.location.z - center.z;
            const factor = 0.9 / Math.max(0.1, Math.hypot(dx, dz));
            mob.applyKnockback({ x: dx * factor, z: dz * factor }, 0.25);
        }
    }
    if (id === "raww") pet.triggerEvent(prefix + "transform");
    pet.dimension.playSound("forgottenisland." + id + "_call", center);
    return roster[id].ability;
}

/** @param {Player} player @param {Entity} pet @param {number} tick
 * @param {string | undefined} held @param {boolean} sneaking */
export function interact(player, pet, tick, held, sneaking) {
    const id = species(pet.typeId);
    if (!id || !player.isValid || !pet.isValid || player.dimension.id !== pet.dimension.id) return;
    const a = player.location, b = pet.location;
    if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 8) return;
    // Re-read the slot after leaving the read-only event. Never consume a swapped item.
    const slot = player.getComponent("inventory")?.container?.getSlot(player.selectedSlotIndex);
    if (!slot || slot.getItem()?.typeId !== held) return;
    const info = roster[id];
    const tame = pet.getComponent("tameable");
    if (!tame) return;
    const message = /** @param {string} text */ (text) => player.onScreenDisplay.setActionBar(info.name + " · " + text);
    if (tame.isTamed && tame.tamedToPlayerId !== player.id) return message("Bonded to another player");
    const age = pet.getDynamicProperty(prefix + "age");
    if (typeof age === "number" && !held) return message("Growing · " + Math.ceil((1200 - age) / 60) + " min");
    if (held === info.gift) {
        const gifts = Number(pet.getDynamicProperty(prefix + "gifts") ?? 0);
        if (tame.isTamed && typeof age === "number") {
            pet.setDynamicProperty(prefix + "age", Math.min(1199, age + 120));
            message("Growing faster");
        } else if (tame.isTamed) {
            const health = pet.getComponent("health");
            if (!health || health.currentValue >= health.effectiveMax) return message("Full health");
            health.setCurrentValue(Math.min(health.effectiveMax, health.currentValue + 6));
            message("Healed");
        } else if (gifts >= 2) {
            if (!tame.tame(player)) return message("Could not bond here");
            pet.triggerEvent(prefix + "bond");
            pet.setDynamicProperty(prefix + "gifts", undefined);
            message("Bonded! Use a Friendship Whistle for " + info.ability);
        } else {
            pet.setDynamicProperty(prefix + "gifts", gifts + 1);
            message("Friendship " + (gifts + 1) + "/3");
        }
        if (player.getGameMode() !== "Creative") {
            if (slot.amount === 1) slot.setItem(undefined);
            else slot.amount -= 1;
        }
        return;
    }
    if (!tame.isTamed) return message("Offer 3 × " + info.gift.slice(10).replace(/_/g, " "));
    if (held === whistle && !sneaking) return message(ability(player, pet, id, tick));
    if (sneaking && (!held || held === whistle)) {
        const guard = held === whistle;
        const key = prefix + (guard ? "defend" : "stay");
        const enabled = !pet.getDynamicProperty(key);
        const mode = guard ? (enabled ? "defend" : "passive") : (enabled ? "stay" : "follow");
        pet.triggerEvent(prefix + mode);
        pet.setDynamicProperty(key, enabled);
        return message(mode);
    }
    if (!held && info.mount) {
        const mount = pet.getComponent("rideable");
        if (mount && !mount.getRiders().length && mount.addRider(player)) return;
    }
    message(info.role + " · " + info.ability);
}
