package com.forgottenisland.client;

import com.forgottenisland.*;
import com.forgottenisland.entity.*;
import com.forgottenisland.network.IslandNetwork;
import com.mojang.blaze3d.platform.InputConstants;
import net.minecraft.client.*;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.network.chat.Component;
import net.minecraft.util.Mth;
import net.minecraft.world.phys.EntityHitResult;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.*;
import net.minecraftforge.event.TickEvent; // @forge
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import org.lwjgl.glfw.GLFW; // @pre26

@Mod.EventBusSubscriber(modid=ForgottenIsland.ID,value=Dist.CLIENT,bus=Mod.EventBusSubscriber.Bus.MOD) // @forge
// @neo @net.neoforged.fml.common.EventBusSubscriber(modid=ForgottenIsland.ID,value=Dist.CLIENT)
public final class ClientHooks {
    public static final KeyMapping ABILITY=new KeyMapping("key.forgottenisland.ability",InputConstants.Type.KEYSYM,GLFW.GLFW_KEY_R,"key.categories.forgottenisland"); // @pre26
    public static final KeyMapping ROAR=new KeyMapping("key.forgottenisland.roar",InputConstants.Type.KEYSYM,GLFW.GLFW_KEY_G,"key.categories.forgottenisland"); // @pre26
    public static final KeyMapping DESCEND=new KeyMapping("key.forgottenisland.descend",InputConstants.Type.KEYSYM,GLFW.GLFW_KEY_C,"key.categories.forgottenisland"); // @pre26
    // @26 static final KeyMapping.Category CATEGORY=new KeyMapping.Category(ForgottenIsland.id("controls"));
    // @26 public static final KeyMapping ABILITY=new KeyMapping("key.forgottenisland.ability",InputConstants.KEY_R,ClientHooks.CATEGORY);
    // @26 public static final KeyMapping ROAR=new KeyMapping("key.forgottenisland.roar",InputConstants.KEY_G,ClientHooks.CATEGORY);
    // @26 public static final KeyMapping DESCEND=new KeyMapping("key.forgottenisland.descend",InputConstants.KEY_C,ClientHooks.CATEGORY);
    public static void openGuide() {Minecraft.getInstance().setScreen(new CreatureGuideScreen());}
    // @neo @SubscribeEvent public static void armor(net.neoforged.neoforge.client.extensions.common.RegisterClientExtensionsEvent event) {
        // @neo event.registerItem(new net.neoforged.neoforge.client.extensions.common.IClientItemExtensions() {
            // @neo @Override public net.minecraft.client.model.HumanoidModel<?> getHumanoidArmorModel( // @pre26
                    // @neo net.minecraft.world.entity.LivingEntity entity, net.minecraft.world.item.ItemStack stack, // @pre26
                    // @neo net.minecraft.world.entity.EquipmentSlot slot, net.minecraft.client.model.HumanoidModel<?> original) { // @pre26
                // @neo return CrystalArmorModel.fitted(slot,original); // @pre26
            // @26 @Override public net.minecraft.client.model.Model getHumanoidArmorModel(net.minecraft.world.item.ItemStack stack,
                    // @26 net.minecraft.client.resources.model.EquipmentClientInfo.LayerType type, net.minecraft.client.model.Model original) {
                // @26 return CrystalArmorModel.fitted(stack,original);
            // @neo }
        // @neo }, com.forgottenisland.arsenal.ArsenalContent.HELMET.get(), com.forgottenisland.arsenal.ArsenalContent.CHESTPLATE.get(),
           // @neo com.forgottenisland.arsenal.ArsenalContent.LEGGINGS.get(), com.forgottenisland.arsenal.ArsenalContent.BOOTS.get());
    // @neo }
    @SubscribeEvent public static void keys(RegisterKeyMappingsEvent e){e.register(ABILITY);e.register(ROAR);e.register(DESCEND);e.register(BossPresentation.SKIP);e.register(BossPresentation.MODE);} // @fml // @pre26
    // @26 @SubscribeEvent public static void keys(RegisterKeyMappingsEvent e){e.registerCategory(CATEGORY);e.register(ABILITY);e.register(ROAR);e.register(DESCEND);e.register(BossPresentation.SKIP);e.register(BossPresentation.MODE);}
    @SubscribeEvent public static void layers(EntityRenderersEvent.RegisterLayerDefinitions e){ // @fml
        for(Species s:Species.values())e.registerLayerDefinition(CreatureModel.layer(s),()->CreatureModel.bake(s)); // @fml
        for(var kind:com.forgottenisland.adventure.BossKind.values())e.registerLayerDefinition(BossModel.layer(kind),()->CreatureModel.bake(kind.species,true)); // @fml
    } // @fml
    @SubscribeEvent public static void renderers(EntityRenderersEvent.RegisterRenderers e){ // @fml // @pre26
        e.registerEntityRenderer(com.forgottenisland.adventure.AdventureContent.ROCKET.get(),MoonRocketRenderer::new); // @fml // @pre26
        ForgottenIsland.TYPES.forEach((s,t)->e.registerEntityRenderer(t.get(),c->new CreatureRenderer(c,s))); // @fml // @pre26
        e.registerEntityRenderer(com.forgottenisland.adventure.AdventureContent.MANANG_BOSS.get(),c->new BossRenderer(c,com.forgottenisland.adventure.BossKind.MANANG)); // @fml // @pre26
        e.registerEntityRenderer(com.forgottenisland.adventure.AdventureContent.BAKUNAWA_BOSS.get(),c->new BossRenderer(c,com.forgottenisland.adventure.BossKind.BAKUNAWA)); // @fml // @pre26
        e.registerEntityRenderer(com.forgottenisland.arsenal.ArsenalContent.FIREBALL.get(),c->new net.minecraft.client.renderer.entity.ThrownItemRenderer<>(c,1.5f,true)); // @fml // @pre26
    // @26 @SubscribeEvent public static void renderers(net.neoforged.neoforge.registries.RegisterEvent event) {
        // @26 event.register(net.minecraft.client.core.registries.ClientRegistries.ENTITY_RENDERER, registry -> {
            // @26 for (var species : Species.values())
                // @26 registry.register(ForgottenIsland.id(species.id), (net.minecraft.client.renderer.entity.EntityRendererProvider<IslandCreature>) c -> new CreatureRenderer(c,species));
            // @26 for (var kind : com.forgottenisland.adventure.BossKind.values())
                // @26 registry.register(ForgottenIsland.id(kind.id), (net.minecraft.client.renderer.entity.EntityRendererProvider<com.forgottenisland.adventure.IslandBoss>) c -> new BossRenderer(c,kind));
            // @26 registry.register(ForgottenIsland.id("moon_rocket"), (net.minecraft.client.renderer.entity.EntityRendererProvider<com.forgottenisland.adventure.MoonRocket>) MoonRocketRenderer::new);
            // @26 registry.register(ForgottenIsland.id("phoenix_fireball"), (net.minecraft.client.renderer.entity.EntityRendererProvider<com.forgottenisland.arsenal.PhoenixFireball>) c -> new net.minecraft.client.renderer.entity.ThrownItemRenderer<>(c,1.5f,true));
        // @26 });
        // @26 event.register(net.minecraft.client.core.registries.ClientRegistries.PARTICLE_PROVIDER,ForgottenIsland.id("memory_mote"),
            // @26 () -> net.minecraft.client.particle.ParticleResources.instantiateSpriteParticleRegistration(ForgottenIsland.MEMORY_MOTE.get(),MemoryMoteParticle.Provider::new));
    // @26 }
    // @26 @SubscribeEvent public static void wings(net.neoforged.neoforge.client.renderstate.RegisterRenderStateModifiersEvent event) {
        // @26 event.registerAvatarEntityModifier(new net.neoforged.neoforge.client.renderstate.AvatarRenderStateModifier(){
            // @26 @Override public <T extends net.minecraft.world.entity.Avatar & net.minecraft.client.entity.ClientAvatarEntity>
                    // @26 void accept(T avatar,net.minecraft.client.renderer.entity.state.AvatarRenderState state) {
                // @26 var chest=avatar.getItemBySlot(net.minecraft.world.entity.EquipmentSlot.CHEST);
                // @26 if(chest.is(com.forgottenisland.adventure.AdventureContent.MANANG_WINGS.get()))state.chestEquipment=chest.copy();
            // @26 }
        // @26 });
    } // @fml
    @SubscribeEvent public static void wearableLayers(EntityRenderersEvent.AddLayers e) { // @fml
        for(String skin:e.getSkins()) { // @forge
        // @neo for(var skin:e.getSkins()) {
            net.minecraft.client.renderer.entity.player.PlayerRenderer renderer=e.getSkin(skin); // @fml // @pre26
            // @26 var renderer=e.getPlayerRenderer(skin);
            if(renderer!=null)renderer.addLayer(new ManangWingsLayer(renderer)); // @fml
        } // @fml
    } // @fml
    @SubscribeEvent public static void particles(RegisterParticleProvidersEvent e){e.registerSpriteSet(ForgottenIsland.MEMORY_MOTE.get(),MemoryMoteParticle.Provider::new);} // @fml // @pre26
    @SubscribeEvent public static void overlays(RegisterGuiOverlaysEvent e){e.registerAboveAll("companion",(gui,g,partial,w,h)->Events.overlay(g,w,h,partial));} // @forge
    // @neo @SubscribeEvent public static void overlays(RegisterGuiLayersEvent e){e.registerAboveAll(ForgottenIsland.id("companion"),(g,t)->Events.overlay(g,g.guiWidth(),g.guiHeight(),t.getGameTimeDeltaPartialTick(false)));} // @pre26
    // @26 @SubscribeEvent public static void overlays(RegisterHudLayersEvent e){e.registerAboveAll(ForgottenIsland.id("companion"),g->Events.overlay(g,g.guiWidth(),g.guiHeight(),g.partialTicks()));}

    @Mod.EventBusSubscriber(modid=ForgottenIsland.ID,value=Dist.CLIENT)
    public static final class Events {
        private static float eclipse;
        private static float eclipseProgress;
        @SubscribeEvent public static void tick(TickEvent.ClientTickEvent event) { // @forge
            if(event.phase!=TickEvent.Phase.END)return; // @forge
        // @fabric public static void tick() {
        // @neo @SubscribeEvent public static void tick(ClientTickEvent.Post event) {
            var mc=Minecraft.getInstance();
            if(mc.level==null||mc.player==null){eclipse=0;return;}
            if(mc.screen==null) {
                IslandCreature target=mc.player.getVehicle() instanceof IslandCreature c?c:mc.hitResult instanceof EntityHitResult hit&&hit.getEntity() instanceof IslandCreature c?c:null;
                while(ABILITY.consumeClick())if(target!=null)IslandNetwork.sendToServer(new IslandNetwork.Request(target.getId(),false));
                while(ROAR.consumeClick())if(target!=null)IslandNetwork.sendToServer(new IslandNetwork.Request(target.getId(),true));
            }
            if(mc.player.getVehicle() instanceof IslandCreature c && mc.player.tickCount%3==0) {
                int v=mc.screen==null?(mc.options.keyJump.isDown()?1:0)-(DESCEND.isDown()?1:0):0;
                c.setRideInput(v);IslandNetwork.sendToServer(new IslandNetwork.Ride(v));
            }
            float strongest=0,progress=0;
            for(var e:mc.level.entitiesForRendering())if(e instanceof IslandCreature c&&c.species==Species.BAKUNAWA&&c.isAlive()&&c.activeTicks()>0&&c.abilityKind()==1&&c.distanceToSqr(mc.player)<96*96) {
                float duration=IslandConfig.ECLIPSE_SECONDS.get()*20f;
                float t=1-c.activeTicks()/duration;
                float strength=Math.min(1,Math.min(t*6,(1-t)*6));
                if(strength>strongest){strongest=strength;progress=t;}
            }
            eclipse=Mth.clamp(strongest,0,1);eclipseProgress=progress;
        }
        @SubscribeEvent public static void fog(ViewportEvent.ComputeFogColor event) { // @fml
        // @fabric public static void fog(com.forgottenisland.client.Atmosphere event) {
            if(eclipse<=0)return;
            event.setRed(event.getRed()*(1-eclipse*.7f));event.setGreen(event.getGreen()*(1-eclipse*.78f));event.setBlue(event.getBlue()*(1-eclipse*.4f));
        }
        static void overlay(GuiGraphics g,int w,int h,float partial) {
            var mc=Minecraft.getInstance();if(mc.player==null||mc.options.hideGui)return;
            if(eclipse>0) {
                int alpha=(int)(eclipse*90);
                g.fillGradient(0,0,w,h,(alpha<<24)|0x10142c,((alpha/3)<<24)|0x302650);
                int cx=w/2,cy=55,r=23;
                disc(g,cx,cy,r,((int)(eclipse*255)<<24)|0xf9e8b4);
                int shadow=cx-55+(int)(eclipseProgress*110);
                disc(g,shadow,cy,r+2,((int)(eclipse*255)<<24)|0x15162e);
                g.drawCenteredString(mc.font,"THE MOON REMEMBERS",cx,cy+34,0xffeddbb6);
            }
            IslandCreature c=mc.player.getVehicle() instanceof IslandCreature ride?ride:mc.hitResult instanceof EntityHitResult hit&&hit.getEntity() instanceof IslandCreature look?look:null;
            if(c==null)return;
            if(c.isMarketResident()) {
                g.drawCenteredString(mc.font,c.species.displayName+" • Festival host",w/2,h-110,0xffffdf9a);
                g.drawCenteredString(mc.font,"Empty-hand use • Greet",w/2,h-96,0xff9be2d0);
                return;
            }
            String text=c.getName().getString()+"  •  "+(c.isTame()?(c.isOrderedToSit()?"Stay":"Follow")+" / "+(c.defending()?"Defend":"Passive"):"Gift: "+c.species.gift.getDescription().getString()+" "+c.friendship()+"/3");
            int width=mc.font.width(text)+24;
            String hint=c.cooldown()>0?"Ability ready in "+((c.cooldown()+19)/20)+"s":"R • "+c.species.ability+(c.species==Species.BAKUNAWA?"   G • Roar":"");
            width=Math.max(width,mc.font.width(hint)+24);
            g.fill(w/2-width/2, h-116,w/2+width/2,h-83,0xd9162430);
            g.drawCenteredString(mc.font,text,w/2,h-110,0xfff7dfb2);
            if(c.isOwnedBy(mc.player))g.drawCenteredString(mc.font,hint,w/2,h-96,0xff9be2d0);
        }
        private static void disc(GuiGraphics g,int cx,int cy,int r,int color) {
            for(int y=-r;y<=r;y++){int x=(int)Math.sqrt(r*r-y*y);g.fill(cx-x,cy+y,cx+x+1,cy+y+1,color);}
        }
    }
}
