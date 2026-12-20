package com.forgottenisland.mixin;

import com.forgottenisland.client.*;
import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.Camera;
import net.minecraft.client.renderer.FogRenderer;
import net.minecraft.client.multiplayer.ClientLevel;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(FogRenderer.class)
abstract class AtmosphereMixin {
    @Shadow private static float fogRed;
    @Shadow private static float fogGreen;
    @Shadow private static float fogBlue;

    @Inject(method="setupColor",at=@At("RETURN"))
    private static void forgottenisland$color(Camera camera,float partial,ClientLevel level,int distance,float darkness,CallbackInfo ci) {
        var fog=new Atmosphere(fogRed,fogGreen,fogBlue);
        ClientHooks.Events.fog(fog);
        BossPresentation.fog(fog);
        fogRed=fog.getRed();fogGreen=fog.getGreen();fogBlue=fog.getBlue();
        RenderSystem.clearColor(fogRed,fogGreen,fogBlue,0);
    }
    @Inject(method="setupFog",at=@At("RETURN"))
    private static void forgottenisland$range(Camera camera,FogRenderer.FogMode mode,float distance,boolean thick,float partial,CallbackInfo ci) {
        var fog=new Atmosphere(camera.getFluidInCamera(),RenderSystem.getShaderFogStart(),RenderSystem.getShaderFogEnd());
        BossPresentation.visibility(fog);
        if(fog.changed()){
            RenderSystem.setShaderFogStart(fog.getNearPlaneDistance());
            RenderSystem.setShaderFogEnd(fog.getFarPlaneDistance());
        }
    }
}
