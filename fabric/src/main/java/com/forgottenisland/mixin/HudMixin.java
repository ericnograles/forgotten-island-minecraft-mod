package com.forgottenisland.mixin;

import com.forgottenisland.client.BossPresentation;
import net.minecraft.client.gui.*;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(Gui.class)
abstract class HudMixin {
    @Inject(method="render",at=@At("HEAD"),cancellable=true)
    private void forgottenisland$scene(GuiGraphics graphics,float partial,CallbackInfo ci) {
        if(BossPresentation.fullScene()){
            BossPresentation.overlay(graphics);
            ci.cancel();
        }
    }
}
