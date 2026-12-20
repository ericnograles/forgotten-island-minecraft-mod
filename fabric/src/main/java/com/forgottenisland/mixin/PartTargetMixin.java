package com.forgottenisland.mixin;

import com.forgottenisland.fabric.BossIndex;
import net.minecraft.world.entity.Entity;
import net.minecraft.server.level.ServerLevel;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(ServerLevel.class)
abstract class PartTargetMixin {
    @Inject(method="getEntityOrPart",at=@At("RETURN"),cancellable=true)
    private void forgottenisland$resolve(int id, CallbackInfoReturnable<Entity> ci) {
        if(ci.getReturnValue()!=null)return;
        var part=((BossIndex)this).forgottenisland$parts().get(id);
        if(part!=null&&!part.getParent().isRemoved())ci.setReturnValue(part);
    }
}
