package com.forgottenisland.client;

import com.forgottenisland.ForgottenIsland;
import com.forgottenisland.IslandConfig;
import com.forgottenisland.adventure.*;
import com.forgottenisland.arsenal.ArsenalContent;
import com.forgottenisland.entity.Species;
import com.forgottenisland.fabric.BossIndex;
import com.forgottenisland.network.IslandNetwork;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.*;
import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayConnectionEvents;
import net.fabricmc.fabric.api.client.particle.v1.ParticleFactoryRegistry;
import net.fabricmc.fabric.api.client.rendering.v1.*;
import net.minecraft.client.renderer.entity.ThrownItemRenderer;
import net.minecraft.client.renderer.entity.player.PlayerRenderer;
import net.minecraft.world.entity.EquipmentSlot;

public final class FabricClient implements ClientModInitializer {
    @Override public void onInitializeClient() {
        ClientPlayNetworking.registerGlobalReceiver(IslandNetwork.SETTINGS, (mc, handler, packet, response) -> {
            var settings = new IslandConfig.Presentation(packet.readVarInt(), packet.readDouble());
            mc.execute(() -> IslandConfig.useServerSettings(settings));
        });
        ClientPlayConnectionEvents.DISCONNECT.register((handler, mc) ->
            IslandConfig.useServerSettings(IslandConfig.localSettings()));
        ClientPlayNetworking.registerGlobalReceiver(IslandNetwork.MOONRISE,
            (mc,handler,packet,response) -> mc.execute(MoonriseScreen::show));
        ClientEntityEvents.ENTITY_LOAD.register(BossIndex::add);
        ClientEntityEvents.ENTITY_UNLOAD.register(BossIndex::remove);
        for(var key:java.util.List.of(ClientHooks.ABILITY, ClientHooks.ROAR, ClientHooks.DESCEND, BossPresentation.SKIP, BossPresentation.MODE))
            KeyBindingHelper.registerKeyBinding(key);
        for(Species species:Species.values()){
            EntityModelLayerRegistry.registerModelLayer(CreatureModel.layer(species),()->CreatureModel.bake(species));
            EntityRendererRegistry.register(ForgottenIsland.TYPES.get(species).get(),c->new CreatureRenderer(c,species));
        }
        for(var kind:BossKind.values())
            EntityModelLayerRegistry.registerModelLayer(BossModel.layer(kind),()->CreatureModel.bake(kind.species,true));
        EntityRendererRegistry.register(AdventureContent.MANANG_BOSS.get(),c->new BossRenderer(c,BossKind.MANANG));
        EntityRendererRegistry.register(AdventureContent.BAKUNAWA_BOSS.get(),c->new BossRenderer(c,BossKind.BAKUNAWA));
        EntityRendererRegistry.register(AdventureContent.ROCKET.get(),MoonRocketRenderer::new);
        EntityRendererRegistry.register(ArsenalContent.FIREBALL.get(),c->new ThrownItemRenderer<>(c,1.5f,true));
        LivingEntityFeatureRendererRegistrationCallback.EVENT.register((type,renderer,features,context)->{
            if(renderer instanceof PlayerRenderer player)features.register(new ManangWingsLayer(player));
        });
        ArmorRenderer.register((matrices,buffers,stack,entity,slot,light,base)->{
            var model=CrystalArmorModel.fitted(slot,base);
            model.setAllVisible(false);
            model.head.visible=slot==EquipmentSlot.HEAD;
            model.body.visible=slot==EquipmentSlot.CHEST||slot==EquipmentSlot.LEGS;
            model.leftArm.visible=model.rightArm.visible=slot==EquipmentSlot.CHEST;
            model.leftLeg.visible=model.rightLeg.visible=slot==EquipmentSlot.LEGS||slot==EquipmentSlot.FEET;
            ArmorRenderer.renderPart(matrices,buffers,light,stack,model,
                ForgottenIsland.id("textures/models/armor/crystal_layer_"+(slot==EquipmentSlot.LEGS?2:1)+".png"));
        },ArsenalContent.HELMET.get(),ArsenalContent.CHESTPLATE.get(),ArsenalContent.LEGGINGS.get(),ArsenalContent.BOOTS.get());
        ParticleFactoryRegistry.getInstance().register(ForgottenIsland.MEMORY_MOTE.get(),MemoryMoteParticle.Provider::new);
        ClientTickEvents.END_CLIENT_TICK.register(mc->{
            ClientHooks.Events.tick();
            BossPresentation.tick();
        });
        HudRenderCallback.EVENT.register((graphics,partial)->{
            if(!BossPresentation.fullScene()) {
                ClientHooks.Events.overlay(graphics,graphics.guiWidth(),graphics.guiHeight(),partial);
                BossPresentation.overlay(graphics);
            }
        });
    }
}
