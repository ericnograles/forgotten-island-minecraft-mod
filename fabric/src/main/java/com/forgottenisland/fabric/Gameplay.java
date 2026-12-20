package com.forgottenisland.fabric;

import com.forgottenisland.ShowcaseCommands;
import com.forgottenisland.adventure.*;
import com.forgottenisland.arsenal.SwordAbilities;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.entity.event.v1.*;
import net.fabricmc.fabric.api.event.lifecycle.v1.*;
import net.fabricmc.fabric.api.event.player.*;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.*;

public final class Gameplay {
    private Gameplay() {}
    public static void register() {
        IslandData.init();
        CommandRegistrationCallback.EVENT.register((dispatcher, registries, environment) -> {
            ShowcaseCommands.register(dispatcher);
            AdventureEvents.commands(dispatcher);
        });
        ServerEntityEvents.ENTITY_LOAD.register(BossIndex::add);
        ServerEntityEvents.ENTITY_UNLOAD.register(BossIndex::remove);
        ServerChunkEvents.CHUNK_LOAD.register(AdventureEvents::chunkLoad);
        ServerChunkEvents.CHUNK_UNLOAD.register(AdventureEvents::chunkUnload);
        ServerTickEvents.END_SERVER_TICK.register(server -> {
            for (var player : server.getPlayerList().getPlayers()) {
                AdventureEvents.playerTick(player);
                BakunawaStomach.tick(player);
                MoonPursuit.reveal(player);
                SwordAbilities.tick(player);
            }
            AdventureEvents.buildChunks(server);
            BossEncounters.tick(server);
            CrystalSwordDamage.cleanup(server);
        });
        ServerLifecycleEvents.SERVER_STOPPED.register(server -> {
            AdventureEvents.stopped(server);
            BossEncounters.stopped(server);
        });
        ServerLivingEntityEvents.ALLOW_DAMAGE.register((entity,source,damage) ->
            !(entity instanceof ServerPlayer p) || !BossEncounters.protectedScene(p));
        ServerLivingEntityEvents.AFTER_DEATH.register((entity,source) -> {
            if(entity instanceof ServerPlayer p) BakunawaStomach.forget(p);
            MoonPursuit.defeated(entity,source);
        });
        ServerPlayerEvents.COPY_FROM.register((oldPlayer,copy,alive) -> {
            var old = IslandData.of(oldPlayer);
            if(old.contains("PlayerPersisted"))IslandData.of(copy).put("PlayerPersisted",old.getCompound("PlayerPersisted").copy());
            SwordAbilities.clone(oldPlayer,copy);
        });
        ServerPlayerEvents.AFTER_RESPAWN.register((oldPlayer,copy,alive) -> MoonPursuit.respawn(copy,alive));
        ServerPlayConnectionEvents.DISCONNECT.register((handler,server) -> SwordAbilities.logout(handler.player));
        PlayerBlockBreakEvents.BEFORE.register((level,player,pos,state,blockEntity) ->
            !(player instanceof ServerPlayer p) || BakunawaStomach.mayBreak(p,pos));
        UseEntityCallback.EVENT.register((player,level,hand,target,hit) -> AdventureEvents.interact(player,target));
        UseBlockCallback.EVENT.register((player,level,hand,hit) ->
            AdventureEvents.preventUse(level,hit.getBlockPos(),player) ? InteractionResult.FAIL : InteractionResult.PASS);
        UseItemCallback.EVENT.register((player,level,hand) -> {
            var stack=player.getItemInHand(hand);
            if(level.dimension()==AdventureContent.STOMACH &&
                (stack.is(net.minecraft.world.item.Items.ENDER_PEARL)||stack.is(net.minecraft.world.item.Items.CHORUS_FRUIT)))
                return InteractionResultHolder.fail(stack);
            return InteractionResultHolder.pass(stack);
        });
    }
}
