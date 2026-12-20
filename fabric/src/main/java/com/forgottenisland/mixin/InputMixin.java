package com.forgottenisland.mixin;

import com.forgottenisland.client.BossPresentation;
import net.minecraft.client.player.*;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(KeyboardInput.class)
abstract class InputMixin {
    @Inject(method="tick",at=@At("TAIL"))
    private void forgottenisland$input(boolean slowed,float speed,CallbackInfo ci) {
        if(!BossPresentation.fullScene())return;
        var input=(Input)(Object)this;
        input.forwardImpulse=input.leftImpulse=0;
        input.jumping=input.shiftKeyDown=input.left=input.right=input.up=input.down=false;
    }
}
