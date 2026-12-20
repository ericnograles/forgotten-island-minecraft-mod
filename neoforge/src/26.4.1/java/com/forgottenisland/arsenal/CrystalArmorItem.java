package com.forgottenisland.arsenal;

import com.forgottenisland.ForgottenIsland;
import java.util.Map;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.item.*;
import net.minecraft.world.item.equipment.*;

public final class CrystalArmorItem extends Item {
    private static final ArmorMaterial MATERIAL = new ArmorMaterial(36,
        Map.of(ArmorType.HELMET,100, ArmorType.CHESTPLATE,900, ArmorType.LEGGINGS,250, ArmorType.BOOTS,69),
        20, SoundEvents.ARMOR_EQUIP_DIAMOND, 4, .1f,
        net.minecraft.tags.TagKey.create(Registries.ITEM,ForgottenIsland.id("repairs_crystal")),
        net.minecraft.resources.ResourceKey.create(EquipmentAssets.ROOT_ID,ForgottenIsland.id("crystal")));
    private final ArmorType type;
    public CrystalArmorItem(String id, ArmorType type) {
        super(com.forgottenisland.Platform.item(id).humanoidArmor(MATERIAL,type).fireResistant().rarity(Rarity.EPIC).durability(switch(type) {
            case HELMET -> 2048;
            case CHESTPLATE -> 4096;
            case LEGGINGS -> 3584;
            case BOOTS -> 1792;
            default -> throw new IllegalArgumentException(type.toString());
        }));
        this.type = type;
    }
    @Override public void appendHoverText(ItemStack stack, TooltipContext ctx, net.minecraft.world.item.component.TooltipDisplay display,java.util.function.Consumer<Component> lines, TooltipFlag flag) {
        lines.accept(Component.literal("Crystal armor strength: " + MATERIAL.defense().get(type)));
        lines.accept(Component.literal("Uses full strength beyond the normal attribute cap."));
        lines.accept(Component.literal("Armor reduces damage by at most 80%; bypass attacks still bypass it."));
        lines.accept(Component.literal("Repair with Prismatic Crystals, or Mending."));
    }
}
