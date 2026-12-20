package com.forgottenisland.mixin;

import com.forgottenisland.client.BossPresentation;
import net.minecraft.client.Minecraft;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

@Mixin(Minecraft.class)
abstract class ClickMixin {
    @Inject(method="startAttack",at=@At("HEAD"),cancellable=true)
    private void forgottenisland$attack(CallbackInfoReturnable<Boolean> ci){
        if(BossPresentation.fullScene())ci.setReturnValue(false);
    }
    @Inject(method={"startUseItem","continueAttack","pickBlock"},at=@At("HEAD"),cancellable=true)
    private void forgottenisland$use(CallbackInfo ci){
        if(BossPresentation.fullScene())ci.cancel();
    }
}
