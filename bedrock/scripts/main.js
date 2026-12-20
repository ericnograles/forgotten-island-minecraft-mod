import { system, world } from "@minecraft/server";
import { interact, species } from "./companions.js";

/** @type {Set<string>} */
const pending = new Set();

world.beforeEvents.playerInteractWithEntity.subscribe(event => {
    const { player, target, itemStack } = event;
    if (!species(target.typeId)) return;
    // Preserve vanilla name tags. All riding, feeding and ability requests go through ownership checks.
    if (itemStack?.typeId === "minecraft:name_tag") return;
    event.cancel = true;
    const key = player.id;
    if (pending.has(key)) return;
    pending.add(key);
    const held = itemStack?.typeId;
    const sneaking = player.isSneaking;
    system.runTimeout(() => pending.delete(key), 6);
    system.run(() => {
        if (player.isValid && target.isValid) interact(player, target, world.getAbsoluteTime(), held, sneaking);
    });
});
