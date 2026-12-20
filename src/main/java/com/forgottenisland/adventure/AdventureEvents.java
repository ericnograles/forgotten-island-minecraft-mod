package com.forgottenisland.adventure;

import com.forgottenisland.ForgottenIsland;
import com.forgottenisland.entity.IslandCreature;
import net.minecraft.commands.Commands;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.*;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.level.chunk.LevelChunk;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.event.*;
import net.minecraftforge.event.entity.living.*;
import net.minecraftforge.event.entity.player.PlayerInteractEvent;
import net.minecraftforge.event.level.ChunkEvent;
import net.minecraftforge.event.server.ServerStoppedEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

@Mod.EventBusSubscriber(modid=ForgottenIsland.ID)
public final class AdventureEvents {
    private static final java.util.Map<ServerLevel,java.util.Set<net.minecraft.world.level.ChunkPos>> PENDING=new java.util.concurrent.ConcurrentHashMap<>();
    static boolean constructionPending(ServerLevel level,net.minecraft.world.level.ChunkPos pos) {
        var queue=PENDING.get(level);return queue!=null&&queue.contains(pos);
    }
    @SubscribeEvent public static void noExplodingBeds(PlayerInteractEvent.RightClickBlock e) { // @fml
        if(e.getLevel().dimension()!=AdventureContent.ISLAND&&e.getLevel().dimension()!=AdventureContent.HIGHLANDS&&e.getLevel().dimension()!=AdventureContent.MOON)return; // @fml
        var block=e.getLevel().getBlockState(e.getPos()).getBlock(); // @fml
        if(block instanceof net.minecraft.world.level.block.BedBlock||block instanceof net.minecraft.world.level.block.RespawnAnchorBlock) { // @fml
            e.setCanceled(true);e.setCancellationResult(InteractionResult.FAIL); // @fml
            if(!e.getLevel().isClientSide)e.getEntity().displayClientMessage(Component.literal("Rest at home. The island keeps your Overworld respawn and return link."),true); // @fml
        } // @fml
    // @fabric public static boolean preventUse(net.minecraft.world.level.Level level,BlockPos pos,net.minecraft.world.entity.player.Player player) {
        // @fabric if(level.dimension()==AdventureContent.STOMACH)return true;
        // @fabric if(level.dimension()!=AdventureContent.ISLAND&&level.dimension()!=AdventureContent.HIGHLANDS&&level.dimension()!=AdventureContent.MOON)return false;
        // @fabric var block=level.getBlockState(pos).getBlock();
        // @fabric if(!(block instanceof net.minecraft.world.level.block.BedBlock||block instanceof net.minecraft.world.level.block.RespawnAnchorBlock))return false;
        // @fabric if(!level.isClientSide)player.displayClientMessage(Component.literal("Rest at home. The island keeps your Overworld respawn and return link."),true);
        // @fabric return true;
    }
    @SubscribeEvent public static void chunkLoad(ChunkEvent.Load e) { // @fml
        if(e.getLevel() instanceof ServerLevel level&&e.getChunk() instanceof LevelChunk chunk&&(level.dimension()==AdventureContent.ISLAND&&IslandWorld.legacyChunk(chunk.getPos())||level.dimension()==AdventureContent.HIGHLANDS&&IslandExpansion.settlementChunk(chunk.getPos()))) // @fml
    // @fabric public static void chunkLoad(ServerLevel level,LevelChunk chunk) {
        // @fabric if((level.dimension()==AdventureContent.ISLAND&&IslandWorld.legacyChunk(chunk.getPos())||level.dimension()==AdventureContent.HIGHLANDS&&IslandExpansion.settlementChunk(chunk.getPos())))
            PENDING.computeIfAbsent(level,k->java.util.concurrent.ConcurrentHashMap.newKeySet()).add(chunk.getPos());
    }
    @SubscribeEvent public static void chunkUnload(ChunkEvent.Unload event){ // @fml
        if(event.getLevel() instanceof ServerLevel l){var pending=PENDING.get(l);if(pending!=null)pending.remove(event.getChunk().getPos());} // @fml
    // @fabric public static void chunkUnload(ServerLevel l,LevelChunk chunk){
        // @fabric var pending=PENDING.get(l);if(pending!=null)pending.remove(chunk.getPos());
    }
    @SubscribeEvent public static void buildChunks(TickEvent.ServerTickEvent e) { // @forge
        if(e.phase!=TickEvent.Phase.END)return; // @forge
    // @neo @SubscribeEvent public static void buildChunks(net.neoforged.neoforge.event.tick.ServerTickEvent.Post e) {
        IslandTravel.finishTick(e.getServer()); // @fml
        StarNecklaceItem.tick(e.getServer()); // @fml
    // @fabric public static void buildChunks(net.minecraft.server.MinecraftServer server) {
        // @fabric IslandTravel.finishTick(server);
        // @fabric StarNecklaceItem.tick(server);
        PENDING.forEach((level,queue)->{
            if(level.getServer()!=e.getServer())return; // @fml
            // @fabric if(level.getServer()!=server)return;
            long deadline=System.nanoTime()+6_000_000;
            var positions=queue.iterator();
            for(int n=0;n<4&&positions.hasNext();n++) {
                if(n>0&&System.nanoTime()>deadline)break;
                var pos=positions.next();
                var data=IslandSavedData.get(e.getServer()); // @fml
                // @fabric var data=IslandSavedData.get(server);
                if(level.dimension()==AdventureContent.HIGHLANDS?data.settled(pos.toLong()):data.chunkBuilt(pos.toLong())&&data.expanded(pos.toLong())){positions.remove();continue;}
                var chunk=level.getChunkSource().getChunkNow(pos.x,pos.z);
                if(chunk!=null){positions.remove();IslandWorld.initialize(level,chunk);}
                // Load fires before FULL promotion; retain work without forcing or blocking chunk loads.

            }
        });
    }
    @SubscribeEvent public static void stopped(ServerStoppedEvent e) { // @fml
        PENDING.keySet().removeIf(level->level.getServer()==e.getServer()); // @fml
        IslandTravel.clear(e.getServer()); // @fml
        StarNecklaceItem.clear(e.getServer()); // @fml
    // @fabric public static void stopped(net.minecraft.server.MinecraftServer server) {
        // @fabric PENDING.keySet().removeIf(level->level.getServer()==server);
        // @fabric IslandTravel.clear(server);
        // @fabric StarNecklaceItem.clear(server);
    }
    @SubscribeEvent public static void commands(RegisterCommandsEvent e) { // @fml
        e.getDispatcher().register(Commands.literal("island").then(Commands.literal("rocket").executes(c -> { // @fml
    // @fabric public static void commands(com.mojang.brigadier.CommandDispatcher<net.minecraft.commands.CommandSourceStack> e) {
        // @fabric e.register(Commands.literal("island").then(Commands.literal("rocket").executes(c -> {
            MoonPursuit.recoverRocket(c.getSource().getPlayerOrException()); return 1;
        })));
        for(boolean legacy:new boolean[]{true,false}){
            e.getDispatcher().register(Commands.literal("island").then(Commands.literal(legacy?"harbor":"market").executes(c->{ // @fml
            // @fabric e.register(Commands.literal("island").then(Commands.literal(legacy?"harbor":"market").executes(c->{
                var p=c.getSource().getPlayerOrException();
                if(p.level().dimension()!=AdventureContent.ISLAND&&p.level().dimension()!=AdventureContent.HIGHLANDS)return 0;
                var l=p.server.getLevel(legacy?AdventureContent.ISLAND:AdventureContent.HIGHLANDS);
                var at=legacy?IslandTravel.ARRIVAL:IslandTravel.MARKET_ENTRY;
                if(l==null)return 0;
                IslandWorld.initialize(l,l.getChunk(at.getX()>>4,at.getZ()>>4));
                var landing=IslandTravel.safeNear(l,at);
                if(landing.isEmpty())return 0;
                BakunawaStomach.transfer(p,l,landing.get());return 1;
            })));
        }
        e.getDispatcher().register(Commands.literal("island").then(Commands.literal("home").executes(c->{ // @fml
        // @fabric e.register(Commands.literal("island").then(Commands.literal("home").executes(c->{
            var p=c.getSource().getPlayerOrException();
            if(!IslandTravel.home(p))c.getSource().sendFailure(Component.literal("Emergency home travel is available only on Forgotten Island."));
            return 1;
        })));
    }
    @SubscribeEvent public static void interact(PlayerInteractEvent.EntityInteract e) { // @fml
        // @neo if(e.getTarget() instanceof IslandCreature pet && pet.isTame() && !pet.isOwnedBy(e.getEntity())
                // @neo && e.getItemStack().is(net.minecraft.world.item.Items.LEAD)) {
            // @neo e.setCanceled(true);
            // @neo e.setCancellationResult(InteractionResult.FAIL);
            // @neo return;
        // @neo }
        if(!(e.getTarget() instanceof IslandCreature c)||!c.getPersistentData().getBoolean("IslandMarketResident"))return; // @fml
        e.setCanceled(true);e.setCancellationResult(InteractionResult.SUCCESS); // @fml
        if(e.getLevel().isClientSide)return; // @fml
    // @fabric public static InteractionResult interact(net.minecraft.world.entity.player.Player player,net.minecraft.world.entity.Entity target) {
        // @fabric if(!(target instanceof IslandCreature c)||!c.isMarketResident())return InteractionResult.PASS;
        // @fabric if(player.level().isClientSide)return InteractionResult.SUCCESS;
        String line=switch(c.species) {
            case RAWW->"Follow the eastern shore to the larger festival quarter! Its junction leads to the mountain, cave and coast. Both bosses are independent.";
            case CHEF->"Kain tayo! Enjoy the merienda stalls. Full bellies make brave adventurers.";
            case ZIPPY->"Watch the glowing ground. A warning gives you time to move!";
            case TIKBALANG->"Follow the parol lanterns. The fork leads to two separate challenges.";
            case SARANGAY->"Our market is a sanctuary. The bosses cannot hurt us here.";
            case BATIBA->"Visit my Memory Hollow beyond the eastern festival. There are glowing berries in a hidden alcove. Your star still remembers home.";
            case MERMAHN->"Welcome to my lagoon! Beyond the eastern shore the moon meets the sea.";
            case BUNGI->"Big wings! Bigger dragon! You can choose either adventure first.";
            case DATU->"Even if your portal is lost, the star finds safe ground near home.";
            case DUWENDE->"Lost your way? /island home always brings you safely out of the island.";
            default->"Maligayang pagdating! Explore the market, then follow either lantern trail.";
        };
        e.getEntity().displayClientMessage(Component.literal(c.species.displayName+": "+line),false); // @fml
        // @fabric player.displayClientMessage(Component.literal(c.species.displayName+": "+line),false);
        c.reactionTicks=40;
        c.level().broadcastEntityEvent(c,(byte)11);
        ((ServerLevel)e.getLevel()).sendParticles(ParticleTypes.HAPPY_VILLAGER,c.getX(),c.getY()+1,c.getZ(),5,.3,.3,.3,.01); // @fml
        // @fabric ((ServerLevel)player.level()).sendParticles(ParticleTypes.HAPPY_VILLAGER,c.getX(),c.getY()+1,c.getZ(),5,.3,.3,.3,.01);
        // @fabric return InteractionResult.SUCCESS;
    }
    @SubscribeEvent public static void residentTick(LivingEvent.LivingTickEvent e) { // @forge
    // @neo @SubscribeEvent public static void residentTick(net.neoforged.neoforge.event.tick.EntityTickEvent.Post e) {
        if(!(e.getEntity() instanceof IslandCreature c)||c.level().isClientSide||!c.getPersistentData().getBoolean("IslandMarketResident"))return; // @fml
    // @fabric public static void residentTick(IslandCreature c) {
        // @fabric if(c.level().isClientSide||!com.forgottenisland.fabric.IslandData.of(c).getBoolean("IslandMarketResident"))return;
        BlockPos home=BlockPos.of(c.getPersistentData().getLong("IslandMarketHome"));
        c.setTarget(null);c.clearFire();
        if(c.tickCount%40==0&&c.distanceToSqr(Vec3.atBottomCenterOf(home))>16) {
            c.getNavigation().moveTo(home.getX()+.5,home.getY(),home.getZ()+.5,.7); // @pre26
            // @26 c.getNavigation().moveTo(home.getX()+.5,home.getY(),home.getZ()+.5,.7);
            if(c.distanceToSqr(Vec3.atBottomCenterOf(home))>144)c.teleportTo(home.getX()+.5,home.getY(),home.getZ()+.5);
        }
        if(c.tickCount%120==Math.floorMod(c.getId(),120))c.level().broadcastEntityEvent(c,(byte)11);
    }
    @SubscribeEvent public static void playerTick(TickEvent.PlayerTickEvent e) { // @forge
        if(e.phase==TickEvent.Phase.END&&e.player instanceof ServerPlayer p&&p.level().dimension()==AdventureContent.ISLAND&&p.getY()<0)IslandTravel.home(p); // @forge
        if(e.phase!=TickEvent.Phase.END||!(e.player instanceof ServerPlayer p)||(p.level().dimension()!=AdventureContent.ISLAND&&p.level().dimension()!=AdventureContent.HIGHLANDS)||p.tickCount%320!=0)return; // @forge
    // @fabric public static void playerTick(net.minecraft.world.entity.player.Player e) {
        // @fabric if(e instanceof ServerPlayer p&&p.level().dimension()==AdventureContent.ISLAND&&p.getY()<0)IslandTravel.home(p);
        // @fabric if(!(e instanceof ServerPlayer p)||(p.level().dimension()!=AdventureContent.ISLAND&&p.level().dimension()!=AdventureContent.HIGHLANDS)||p.tickCount%320!=0)return;
    // @neo @SubscribeEvent public static void playerTick(net.neoforged.neoforge.event.tick.PlayerTickEvent.Post e) {
        // @neo if(e.getEntity() instanceof ServerPlayer p&&p.level().dimension()==AdventureContent.ISLAND&&p.getY()<0)IslandTravel.home(p);
        // @neo if(!(e.getEntity() instanceof ServerPlayer p)||(p.level().dimension()!=AdventureContent.ISLAND&&p.level().dimension()!=AdventureContent.HIGHLANDS)||p.tickCount%320!=0)return;
        int x=p.getBlockX(),z=p.getBlockZ();
        var sound=IslandLayout.cavern(x,z)?AdventureContent.CAVE_AMBIENCE.get():IslandLayout.mountain(x,z)<160?AdventureContent.MOUNTAIN_AMBIENCE.get():IslandLayout.coast(x,z)<150?AdventureContent.COAST_AMBIENCE.get():IslandLayout.market(x,z)||Math.abs(x)<38&&Math.abs(z)<60?AdventureContent.FESTIVAL.get():net.minecraft.sounds.SoundEvents.AMBIENT_CAVE.value();
        p.playNotifySound(sound,net.minecraft.sounds.SoundSource.AMBIENT,.45f,1); // @pre26
        // @26 com.forgottenisland.Platform.sound(p,sound,net.minecraft.sounds.SoundSource.AMBIENT,.45f,1);
    }
}
