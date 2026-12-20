package com.forgottenisland.fabric;

import com.forgottenisland.ForgottenIsland;
import net.fabricmc.fabric.api.attachment.v1.*;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.world.entity.Entity;

/** Persistent portal, reward and ability state owned by Fabric's entity attachment lifecycle. */
public final class IslandData {
    private static final AttachmentType<CompoundTag> DATA =
        AttachmentRegistry.createPersistent(ForgottenIsland.id("journal"), CompoundTag.CODEC);
    private IslandData() {}
    public static void init() {} // Register before worlds or players are loaded.
    public static CompoundTag of(Entity entity) {
        return ((AttachmentTarget)entity).getAttachedOrCreate(DATA,CompoundTag::new);
    }
}
