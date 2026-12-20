package com.forgottenisland.arsenal;

import java.util.function.Supplier;
import net.minecraft.core.registries.Registries;
import com.forgottenisland.ForgottenIsland;
import net.minecraft.world.entity.*;
import net.minecraft.world.item.*;

public final class ArsenalContent {
    public static final Supplier<Item> PRISMATIC_CRYSTAL=ForgottenIsland.ITEMS.register("prismatic_crystal",()->new Item(new Item.Properties().fireResistant().rarity(Rarity.RARE))); // @pre26
    // @26 public static final Supplier<Item> PRISMATIC_CRYSTAL=ForgottenIsland.ITEMS.register("prismatic_crystal",()->new Item(com.forgottenisland.Platform.item("prismatic_crystal").fireResistant().rarity(Rarity.RARE)));
    public static final Supplier<Item> SAPPHIRE=ForgottenIsland.ITEMS.register("sapphire_soul_sword",()->new ArsenalSwordItem(ArsenalSwordItem.Power.SAPPHIRE));
    public static final Supplier<Item> PHOENIX=ForgottenIsland.ITEMS.register("phoenix_sword",()->new ArsenalSwordItem(ArsenalSwordItem.Power.PHOENIX));
    public static final Supplier<Item> HELMET=armor("crystal_helmet",ArmorItem.Type.HELMET); // @pre26
    public static final Supplier<Item> CHESTPLATE=armor("crystal_chestplate",ArmorItem.Type.CHESTPLATE); // @pre26
    public static final Supplier<Item> LEGGINGS=armor("crystal_leggings",ArmorItem.Type.LEGGINGS); // @pre26
    public static final Supplier<Item> BOOTS=armor("crystal_boots",ArmorItem.Type.BOOTS); // @pre26
    public static final Supplier<EntityType<PhoenixFireball>> FIREBALL=ForgottenIsland.ENTITIES.register("phoenix_fireball",()->EntityType.Builder.<PhoenixFireball>of(PhoenixFireball::new,MobCategory.MISC).sized(.5f,.5f).clientTrackingRange(8).updateInterval(1).build(ForgottenIsland.ID+":phoenix_fireball")); // @fml // @pre26
    // @fabric public static final Supplier<EntityType<PhoenixFireball>> FIREBALL=ForgottenIsland.ENTITIES.register("phoenix_fireball",()->net.fabricmc.fabric.api.object.builder.v1.entity.FabricEntityTypeBuilder.<PhoenixFireball>create(MobCategory.MISC, PhoenixFireball::new).dimensions(net.minecraft.world.entity.EntityDimensions.scalable(.5f,.5f)).trackRangeChunks(8).trackedUpdateRate(1).build());
    private static Supplier<Item> armor(String id,ArmorItem.Type type){return ForgottenIsland.ITEMS.register(id,()->new CrystalArmorItem(type));} // @pre26
    // @26 public static final Supplier<Item> HELMET=armor("crystal_helmet",net.minecraft.world.item.equipment.ArmorType.HELMET);
    // @26 public static final Supplier<Item> CHESTPLATE=armor("crystal_chestplate",net.minecraft.world.item.equipment.ArmorType.CHESTPLATE);
    // @26 public static final Supplier<Item> LEGGINGS=armor("crystal_leggings",net.minecraft.world.item.equipment.ArmorType.LEGGINGS);
    // @26 public static final Supplier<Item> BOOTS=armor("crystal_boots",net.minecraft.world.item.equipment.ArmorType.BOOTS);
    // @26 public static final Supplier<EntityType<PhoenixFireball>> FIREBALL=ForgottenIsland.ENTITIES.register("phoenix_fireball",()->EntityType.Builder.<PhoenixFireball>of(PhoenixFireball::new,MobCategory.MISC).sized(.5f,.5f).clientTrackingRange(8).updateInterval(1).build(com.forgottenisland.Platform.entity("phoenix_fireball")));
    // @26 private static Supplier<Item> armor(String id,net.minecraft.world.item.equipment.ArmorType type){return ForgottenIsland.ITEMS.register(id,()->new CrystalArmorItem(id,type));}
    public static void init(){}
    public static void creative(CreativeModeTab.Output out){for(var item:java.util.List.of(PRISMATIC_CRYSTAL,SAPPHIRE,PHOENIX,HELMET,CHESTPLATE,LEGGINGS,BOOTS))out.accept(item.get());}
    private ArsenalContent(){}
}
