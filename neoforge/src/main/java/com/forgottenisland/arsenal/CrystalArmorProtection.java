package com.forgottenisland.arsenal;

import com.forgottenisland.ForgottenIsland;
import net.minecraft.tags.DamageTypeTags;
import net.minecraft.world.damagesource.CombatRules;
import net.minecraft.world.entity.ai.attributes.*;
import net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent;
import net.neoforged.bus.api.*;
import net.neoforged.fml.common.Mod;

/** Keep vanilla armor/toughness, enchantment and absorption order, but honor literal crystal strength. */
@net.neoforged.fml.common.EventBusSubscriber(modid=ForgottenIsland.ID)
public final class CrystalArmorProtection {
    public static double uncapped(AttributeInstance attribute){
        double base=attribute.getBaseValue();
        for(var m:attribute.getModifiers())if(m.operation()==AttributeModifier.Operation.ADD_VALUE)base+=m.amount();
        double value=base;
        for(var m:attribute.getModifiers())if(m.operation()==AttributeModifier.Operation.ADD_MULTIPLIED_BASE)value+=base*m.amount();
        for(var m:attribute.getModifiers())if(m.operation()==AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL)value*=1+m.amount();
        return Math.max(0,value);
    }
    public static float correctedInput(LivingIncomingDamageEvent e,float damage,float capped,float full,float toughness){
        float desired=CombatRules.getDamageAfterAbsorb(e.getEntity(),damage,e.getSource(),full,toughness),lo=0,hi=damage; // @pre26
        // @26 // At 100 armor even the 20% floor reaches the maximum protection. Higher inputs invert Math.clamp bounds.
        // @26 float desired=CombatRules.getDamageAfterAbsorb(e.getEntity(),damage,e.getSource(),Math.min(100f,full),toughness),lo=0,hi=damage;
        // Invert the normal monotonic armor calculation; vanilla then applies armor exactly once.
        for(int i=0;i<32;i++){float mid=(lo+hi)*.5f;if(CombatRules.getDamageAfterAbsorb(e.getEntity(),mid,e.getSource(),capped,toughness)<desired)lo=mid;else hi=mid;}
        return (lo+hi)*.5f;
    }
    @SubscribeEvent(priority=EventPriority.LOWEST) public static void protect(LivingIncomingDamageEvent e){
        if(e.getEntity().level().isClientSide||e.getSource().is(DamageTypeTags.BYPASSES_ARMOR)||!Float.isFinite(e.getAmount())||e.getAmount()<=0)return;
        boolean crystal=false;for(var stack:e.getEntity().getArmorSlots())if(stack.getItem() instanceof CrystalArmorItem){crystal=true;break;} // @pre26
        // @26 boolean crystal=false;for(var slot:net.minecraft.world.entity.EquipmentSlot.values())if(slot.isArmor()&&e.getEntity().getItemBySlot(slot).getItem() instanceof CrystalArmorItem){crystal=true;break;}
        if(!crystal)return;
        var armor=e.getEntity().getAttribute(Attributes.ARMOR);if(armor==null)return;
        float capped=e.getEntity().getArmorValue(),full=(float)uncapped(armor);
        if(full>capped)e.setAmount(correctedInput(e,e.getAmount(),capped,full,(float)e.getEntity().getAttributeValue(Attributes.ARMOR_TOUGHNESS)));
    }
    private CrystalArmorProtection(){}
}
