package com.forgottenisland.client;

import com.forgottenisland.ForgottenIsland;
import com.forgottenisland.adventure.BossKind;
import com.forgottenisland.entity.Species;
import net.minecraft.client.Minecraft;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.event.TickEvent; // @forge
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

/** Included only in the opt-in development run. Never load a save or connect to a server. */
@Mod.EventBusSubscriber(modid=ForgottenIsland.ID, value=Dist.CLIENT)
public final class ClientSmoke { // @fml
// @fabric public final class ClientSmoke implements net.fabricmc.api.ClientModInitializer {
    // @fabric @Override public void onInitializeClient() {
        // @fabric net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents.END_CLIENT_TICK.register(mc -> check());
    // @fabric }
    private static boolean done;

    @SubscribeEvent public static void check(TickEvent.ClientTickEvent event) { // @forge
        if (event.phase != TickEvent.Phase.END) return; // @forge
    // @fabric public static void check() {
    // @neo @SubscribeEvent public static void check(net.neoforged.neoforge.client.event.ClientTickEvent.Post event) {
        var mc = Minecraft.getInstance();
        if (done || mc.screen == null || mc.getOverlay() != null || mc.getModelManager().getMissingModel() == null) return; // @pre26
        // @26 if (done || mc.gui.screen() == null || mc.gui.overlay() != null || mc.getModelManager().getMissingModels().item() == null) return;
        done = true;
        int count = 0;
        for (var item : BuiltInRegistries.ITEM) {
            var key = BuiltInRegistries.ITEM.getKey(item);
            if (!key.getNamespace().equals(ForgottenIsland.ID)) continue;
            if (mc.getItemRenderer().getModel(item.getDefaultInstance(), null, null, 0) == mc.getModelManager().getMissingModel()) // @pre26
            // @26 if (mc.getModelManager().getItemModel(key) == mc.getModelManager().getMissingModels().item())
                throw new IllegalStateException("Missing item model " + key);
            count++;
        }
        if (count < Species.values().length) throw new IllegalStateException("Missing item registrations");
        for (Species species : Species.values()) mc.getEntityModels().bakeLayer(CreatureModel.layer(species));
        for (BossKind kind : BossKind.values()) mc.getEntityModels().bakeLayer(BossModel.layer(kind));
        System.out.println("Forgotten Island client smoke passed for " + count + " items");
        mc.stop();
    }
}
