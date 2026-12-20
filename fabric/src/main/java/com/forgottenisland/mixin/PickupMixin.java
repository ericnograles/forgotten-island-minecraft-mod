package com.forgottenisland.mixin;

import com.forgottenisland.adventure.BossEncounters;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(ItemEntity.class)
abstract class PickupMixin {
    @Inject(method="playerTouch",at=@At(value="INVOKE",target="Lnet/minecraft/world/entity/player/Player;take(Lnet/minecraft/world/entity/Entity;I)V"))
    private void forgottenisland$collect(Player player, CallbackInfo ci) {
        if(player instanceof ServerPlayer p) BossEncounters.pickup(p,(ItemEntity)(Object)this);
    }
}
