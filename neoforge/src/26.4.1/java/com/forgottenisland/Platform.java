package com.forgottenisland;

import net.minecraft.core.registries.*;
import net.minecraft.network.protocol.game.ClientboundSoundPacket;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.*;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;

public final class Platform {
    public static Item.Properties item(String id) {
        return new Item.Properties().setId(ResourceKey.create(Registries.ITEM, ForgottenIsland.id(id)));
    }
    public static ResourceKey<EntityType<?>> entity(String id) {
        return ResourceKey.create(Registries.ENTITY_TYPE,ForgottenIsland.id(id));
    }
    public static ResourceKey<Block> block(String id) {
        return ResourceKey.create(Registries.BLOCK,ForgottenIsland.id(id));
    }
    public static void sound(ServerPlayer player,SoundEvent sound,SoundSource source,float volume,float pitch) {
        player.connection.send(new ClientboundSoundPacket(BuiltInRegistries.SOUND_EVENT.wrapAsHolder(sound), source,
            player.getX(),player.getY(),player.getZ(),volume,pitch,player.getRandom().nextLong()));
    }
}
