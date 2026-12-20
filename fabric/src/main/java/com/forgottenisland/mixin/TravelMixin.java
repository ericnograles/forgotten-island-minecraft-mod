package com.forgottenisland.mixin;

import com.forgottenisland.adventure.BakunawaStomach;
import net.minecraft.world.entity.Entity;
import net.minecraft.server.level.*;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

@Mixin(ServerPlayer.class)
abstract class TravelMixin {
    @Inject(method="changeDimension",at=@At("HEAD"),cancellable=true)
    private void forgottenisland$change(ServerLevel target,CallbackInfoReturnable<Entity> ci){
        if(BakunawaStomach.blocked((ServerPlayer)(Object)this))ci.setReturnValue(null);
    }
    @Inject(method="teleportTo(Lnet/minecraft/server/level/ServerLevel;DDDFF)V",at=@At("HEAD"),cancellable=true)
    private void forgottenisland$travel(ServerLevel target,double x,double y,double z,float yaw,float pitch,CallbackInfo ci){
        var player=(ServerPlayer)(Object)this;
        if(BakunawaStomach.blocked(player)&&!player.hasPermissions(2))ci.cancel();
    }
}
