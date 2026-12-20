package com.forgottenisland.adventure;

import com.forgottenisland.ForgottenIsland;
import com.forgottenisland.arsenal.ArsenalSwordItem;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.player.Player;
import net.minecraftforge.event.TickEvent; // @forge
import net.minecraftforge.event.entity.player.AttackEntityEvent;
import net.minecraftforge.event.entity.living.LivingHurtEvent; // @forge
// @neo import net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent;
import net.minecraftforge.eventbus.api.*;
import net.minecraftforge.fml.common.Mod;
import java.util.*;

/** Preserve vanilla timing/critical logic while correcting the capped attack attribute. */
@Mod.EventBusSubscriber(modid=ForgottenIsland.ID)
public final class CrystalSwordDamage {
    private record Hit(UUID target,long tick) {}
    private static final Map<UUID,Hit> PRIMARY=new HashMap<>();
    @SubscribeEvent public static void attack(AttackEntityEvent e) { // @fml
        Player p=e.getEntity(); // @fml
    // @fabric public static void attack(Player p,net.minecraft.world.entity.Entity target) {
        if(!p.level().isClientSide&&p.getMainHandItem().getItem() instanceof ArsenalSwordItem)
            PRIMARY.put(p.getUUID(),new Hit((e.getTarget() instanceof BossPart part?part.getParent():e.getTarget()).getUUID(),p.level().getGameTime())); // @fml
            // @fabric PRIMARY.put(p.getUUID(),new Hit((target instanceof BossPart part?part.getParent():target).getUUID(),p.level().getGameTime()));
    }
    @SubscribeEvent(priority=EventPriority.HIGHEST) public static void correctAttributeCap(LivingHurtEvent e) { // @forge
    // @fabric public static void correctAttributeCap(com.forgottenisland.fabric.Damage e) {
    // @neo @SubscribeEvent(priority=EventPriority.HIGHEST) public static void correctAttributeCap(LivingIncomingDamageEvent e) {
        if(e.getEntity() instanceof IslandBoss)return;
        if(!e.getSource().is(net.minecraft.world.damagesource.DamageTypes.PLAYER_ATTACK)||!(e.getSource().getDirectEntity() instanceof Player p)||p.level().isClientSide||!(p.getMainHandItem().getItem() instanceof ArsenalSwordItem sword))return;
        Hit hit=PRIMARY.get(p.getUUID());
        if(hit==null||hit.tick!=p.level().getGameTime()||!hit.target.equals(e.getEntity().getUUID()))return;
        PRIMARY.remove(p.getUUID());
        double effective=p.getAttributeValue(Attributes.ATTACK_DAMAGE);
        if(effective>0&&Double.isFinite(effective))e.setAmount(e.getAmount()*(sword.power.damage/(float)effective));
    }
    @SubscribeEvent public static void cleanup(TickEvent.ServerTickEvent e) { // @forge
        if(e.phase==TickEvent.Phase.END)PRIMARY.clear(); // @forge
    // @fabric public static void cleanup(net.minecraft.server.MinecraftServer server) {
        // @fabric PRIMARY.clear();
    // @neo @SubscribeEvent public static void cleanup(net.neoforged.neoforge.event.tick.ServerTickEvent.Post e) {
        // @neo PRIMARY.clear();
    }
}
