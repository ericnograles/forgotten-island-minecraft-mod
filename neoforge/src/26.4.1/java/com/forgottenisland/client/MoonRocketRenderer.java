package com.forgottenisland.client;

import com.forgottenisland.adventure.*;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.entity.*;
import net.minecraft.client.renderer.texture.*;
import net.minecraft.world.item.ItemDisplayContext;

public final class MoonRocketRenderer extends EntityRenderer<MoonRocket,net.minecraft.client.renderer.entity.state.ThrownItemRenderState> {
    private final net.minecraft.client.renderer.item.ItemModelResolver items;
    public MoonRocketRenderer(EntityRendererProvider.Context context) { super(context); shadowRadius=.8f;items=context.getItemModelResolver(); }
    @Override public net.minecraft.client.renderer.entity.state.ThrownItemRenderState createRenderState() {
        return new net.minecraft.client.renderer.entity.state.ThrownItemRenderState();
    }
    @Override protected int getBlockLightLevel(MoonRocket ship,net.minecraft.core.BlockPos pos){return Math.max(8,super.getBlockLightLevel(ship,pos));}
    @Override public void extractRenderState(MoonRocket ship,net.minecraft.client.renderer.entity.state.ThrownItemRenderState state,float partial) {
        super.extractRenderState(ship,state,partial);
        items.updateForNonLiving(state.item,AdventureContent.MOON_ROCKET.get().getDefaultInstance(),ItemDisplayContext.NONE,ship);
    }
    @Override public void submit(net.minecraft.client.renderer.entity.state.ThrownItemRenderState state,PoseStack pose,
            net.minecraft.client.renderer.SubmitNodeCollector buffers,net.minecraft.client.renderer.state.level.CameraRenderState camera) {
        pose.pushPose();
        pose.translate(0,1.02,0);
        pose.scale(2.05f,2.05f,2.05f);
        state.item.submit(pose,buffers,state.lightCoords,OverlayTexture.NO_OVERLAY,state.outlineColor);
        pose.popPose();
        super.submit(state,pose,buffers,camera);
    }
}
