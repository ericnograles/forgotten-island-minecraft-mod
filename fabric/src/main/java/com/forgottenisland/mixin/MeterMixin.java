package com.forgottenisland.mixin;

import com.forgottenisland.adventure.BossKind;
import com.forgottenisland.client.*;
import java.util.*;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.*;
import net.minecraft.world.BossEvent;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(BossHealthOverlay.class)
abstract class MeterMixin {
    @Shadow @Final private Map<UUID,LerpingBossEvent> events;
    @Shadow protected abstract void drawBar(GuiGraphics graphics,int x,int y,BossEvent event);

    @Inject(method="render",at=@At("HEAD"),cancellable=true)
    private void forgottenisland$meter(GuiGraphics graphics,CallbackInfo ci) {
        if(events.values().stream().noneMatch(b->b.getName().getString().startsWith(BossKind.MANANG.title)
                ||b.getName().getString().startsWith(BossKind.BAKUNAWA.title)))return;
        ci.cancel();
        int top=12, center=graphics.guiWidth()/2;
        for(var event:events.values()){
            var bar=new Atmosphere.Bar(graphics,event,top);
            BossPresentation.bossMeter(bar);
            if(bar.height()>0)top+=bar.height();
            else{
                drawBar(graphics,center-91,top,event);
                graphics.drawCenteredString(Minecraft.getInstance().font,event.getName(),center,top-9,0xffffffff);
                top+=19;
            }
            if(top>=graphics.guiHeight()/3)break;
        }
    }
}
