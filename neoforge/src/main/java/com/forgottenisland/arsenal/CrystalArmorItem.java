package com.forgottenisland.arsenal;

import com.forgottenisland.ForgottenIsland;
import java.util.List;
import java.util.Map;
import net.minecraft.core.Holder;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.item.*;
import net.minecraft.world.item.crafting.Ingredient;
import net.neoforged.neoforge.registries.DeferredRegister;

public final class CrystalArmorItem extends ArmorItem {
    public static final DeferredRegister<ArmorMaterial> MATERIALS =
        DeferredRegister.create(Registries.ARMOR_MATERIAL, ForgottenIsland.ID);
    private static final Holder<ArmorMaterial> MATERIAL = MATERIALS.register("crystal", () -> new ArmorMaterial(
        Map.of(Type.HELMET, 100, Type.CHESTPLATE, 900, Type.LEGGINGS, 250, Type.BOOTS, 69),
        20, SoundEvents.ARMOR_EQUIP_DIAMOND, () -> Ingredient.of(ArsenalContent.PRISMATIC_CRYSTAL.get()),
        List.of(new ArmorMaterial.Layer(ForgottenIsland.id("crystal"))), 4, .1f));

    public CrystalArmorItem(Type type) {
        super(MATERIAL, type, new Item.Properties().fireResistant().rarity(Rarity.EPIC).durability(switch (type) {
            case HELMET -> 2048;
            case CHESTPLATE -> 4096;
            case LEGGINGS -> 3584;
            case BOOTS -> 1792;
            default -> throw new IllegalArgumentException(type.toString());
        }));
    }
    @Override public void appendHoverText(ItemStack stack, TooltipContext ctx, List<Component> lines, TooltipFlag flag) {
        lines.add(Component.literal("Crystal armor strength: " + getDefense()));
        lines.add(Component.literal("Uses full strength beyond the normal attribute cap."));
        lines.add(Component.literal("Armor reduces damage by at most 80%; bypass attacks still bypass it."));
        lines.add(Component.literal("Repair with Prismatic Crystals, or Mending."));
    }
}
