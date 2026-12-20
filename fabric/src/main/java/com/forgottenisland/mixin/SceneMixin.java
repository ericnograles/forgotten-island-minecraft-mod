package com.forgottenisland.mixin;

import com.forgottenisland.client.BossPresentation;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.Camera;
import net.minecraft.client.renderer.GameRenderer;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(GameRenderer.class)
abstract class SceneMixin {
    @Inject(method="render",at=@At("HEAD"))
    private void forgottenisland$camera(float partial,long time,boolean world,CallbackInfo ci) {
        BossPresentation.renderTick(partial);
    }
    @Inject(method="renderItemInHand",at=@At("HEAD"),cancellable=true)
    private void forgottenisland$hands(PoseStack pose,Camera camera,float partial,CallbackInfo ci) {
        if(BossPresentation.fullScene())ci.cancel();
    }
}
