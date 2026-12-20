package com.forgottenisland.adventure;

import net.minecraft.network.chat.Component;
import net.minecraft.world.item.*;
import net.minecraft.world.level.Level;
import java.util.List;
import javax.annotation.Nullable;

public final class ManangWingsItem extends ElytraItem { // @fml // @pre26
// @fabric public final class ManangWingsItem extends ElytraItem implements net.fabricmc.fabric.api.entity.event.v1.FabricElytraItem {
    public ManangWingsItem(){super(new Item.Properties().durability(648).rarity(Rarity.EPIC));} // @pre26
    @Override public boolean isValidRepairItem(ItemStack damaged,ItemStack ingredient){return ingredient.is(Items.PHANTOM_MEMBRANE);} // @pre26
// @26 public final class ManangWingsItem extends Item {
    // @26 public ManangWingsItem(){super(com.forgottenisland.Platform.item("manang_wings").durability(648).equippable(net.minecraft.world.entity.EquipmentSlot.CHEST).component(net.minecraft.core.component.DataComponents.GLIDER,net.minecraft.util.Unit.INSTANCE).repairable(Items.PHANTOM_MEMBRANE).enchantable(1).rarity(Rarity.EPIC));}
    @Override public void appendHoverText(ItemStack stack,@Nullable Level level,List<Component> lines,TooltipFlag flag) { // @120
    // @neo @Override public void appendHoverText(ItemStack stack,TooltipContext level,List<Component> lines,TooltipFlag flag) {
        lines.add(Component.literal("Chest slot • Jump again while falling to glide."));
        lines.add(Component.literal("648 durability • 1 durability each second of flight."));
        lines.add(Component.literal("Repair with phantom membranes; supports Mending."));
        lines.add(Component.literal("Firework rockets boost flight as with Elytra."));
    }
}
