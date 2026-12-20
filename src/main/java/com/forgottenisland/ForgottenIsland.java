package com.forgottenisland;

import java.util.function.Supplier;
import com.forgottenisland.entity.IslandCreature;
import com.forgottenisland.entity.Species;
import com.forgottenisland.item.GuideItem;
import com.forgottenisland.network.IslandNetwork;
import com.forgottenisland.adventure.AdventureContent;
import net.minecraft.core.registries.Registries;
import net.minecraft.core.particles.ParticleType;
import net.minecraft.core.particles.SimpleParticleType;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.MobCategory;
import net.minecraft.world.item.*;
import net.minecraftforge.common.ForgeSpawnEggItem; // @forge
import net.minecraftforge.common.MinecraftForge; // @forge
// @neo import net.neoforged.neoforge.common.DeferredSpawnEggItem; // @pre26
// @neo import net.neoforged.neoforge.common.NeoForge;
import net.minecraftforge.event.entity.EntityAttributeCreationEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.config.ModConfig;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext; // @forge
import net.minecraftforge.fml.ModLoadingContext; // @forge
// @neo import net.neoforged.bus.api.IEventBus;
// @neo import net.neoforged.fml.ModContainer;
import net.minecraftforge.registries.*;
import java.util.EnumMap;

@Mod(ForgottenIsland.ID)
public final class ForgottenIsland { // @fml
// @fabric public final class ForgottenIsland implements net.fabricmc.api.ModInitializer {
    public static final String ID = "forgottenisland";
    public static final DeferredRegister<EntityType<?>> ENTITIES = DeferredRegister.create(Registries.ENTITY_TYPE, ID);
    public static final DeferredRegister<Item> ITEMS = DeferredRegister.create(Registries.ITEM, ID);
    public static final DeferredRegister<SoundEvent> SOUNDS = DeferredRegister.create(Registries.SOUND_EVENT, ID);
    public static final DeferredRegister<ParticleType<?>> PARTICLES = DeferredRegister.create(Registries.PARTICLE_TYPE, ID);
    public static final Supplier<SimpleParticleType> MEMORY_MOTE = PARTICLES.register("memory_mote",()->new SimpleParticleType(false)); // @fml
    // @fabric public static final Supplier<SimpleParticleType> MEMORY_MOTE = PARTICLES.register("memory_mote",()->net.fabricmc.fabric.api.particle.v1.FabricParticleTypes.simple());
    public static final DeferredRegister<CreativeModeTab> TABS = DeferredRegister.create(Registries.CREATIVE_MODE_TAB, ID);
    public static final EnumMap<Species, Supplier<EntityType<IslandCreature>>> TYPES = new EnumMap<>(Species.class);
    public static final EnumMap<Species, Supplier<Item>> EGGS = new EnumMap<>(Species.class);
    public static final EnumMap<Species, Supplier<SoundEvent>> CALLS = new EnumMap<>(Species.class);
    public static final Supplier<Item> GUIDE = ITEMS.register("creature_guide", GuideItem::new);
    public static final Supplier<Item> WHISTLE = ITEMS.register("friendship_whistle", () -> new Item(new Item.Properties().stacksTo(1))); // @pre26
    public static final Supplier<Item> SHOWCASE = ITEMS.register("showcase_wand", () -> new Item(new Item.Properties().stacksTo(1).rarity(Rarity.EPIC))); // @pre26
    // @26 public static final Supplier<Item> WHISTLE = ITEMS.register("friendship_whistle", () -> new Item(com.forgottenisland.Platform.item("friendship_whistle").stacksTo(1)));
    // @26 public static final Supplier<Item> SHOWCASE = ITEMS.register("showcase_wand", () -> new Item(com.forgottenisland.Platform.item("showcase_wand").stacksTo(1).rarity(Rarity.EPIC)));
    static {
        for (Species s : Species.values()) {
            var type = ENTITIES.register(s.id, () -> {
                var builder=EntityType.Builder.<IslandCreature>of((t,l) -> new IslandCreature(t,l,s), MobCategory.CREATURE) // @fml
                    .sized(s.width,s.height).clientTrackingRange(12).updateInterval(2); // @fml
                // @fabric var builder=net.fabricmc.fabric.api.object.builder.v1.entity.FabricEntityTypeBuilder.<IslandCreature>create(MobCategory.CREATURE, (t,l) -> new IslandCreature(t,l,s))
                    // @fabric .dimensions(net.minecraft.world.entity.EntityDimensions.scalable(s.width,s.height)).trackRangeChunks(12).trackedUpdateRate(2);
                if(s==Species.CHEF) builder.fireImmune();
                return builder.build(ID+":"+s.id); // @fml // @pre26
                // @fabric return builder.build();
                // @26 return builder.build(Platform.entity(s.id));
            });
            TYPES.put(s,type);
            EGGS.put(s, ITEMS.register(s.id+"_spawn_egg", () -> s==Species.BAKUNAWA?new com.forgottenisland.egg.BakunawaEggItem():new ForgeSpawnEggItem(type,s.primaryColor,s.accentColor,new Item.Properties()))); // @forge
            // @fabric EGGS.put(s, ITEMS.register(s.id+"_spawn_egg", () -> s==Species.BAKUNAWA?new com.forgottenisland.egg.BakunawaEggItem():new SpawnEggItem(type.get(),s.primaryColor,s.accentColor,new Item.Properties())));
            // @neo EGGS.put(s, ITEMS.register(s.id+"_spawn_egg", () -> s==Species.BAKUNAWA?new com.forgottenisland.egg.BakunawaEggItem():new DeferredSpawnEggItem(type,s.primaryColor,s.accentColor,new Item.Properties()))); // @pre26
            // @26 EGGS.put(s, ITEMS.register(s.id+"_spawn_egg", () -> s==Species.BAKUNAWA?new com.forgottenisland.egg.BakunawaEggItem():new SpawnEggItem(Platform.item(s.id+"_spawn_egg").spawns(type.get()))));
            CALLS.put(s, SOUNDS.register(s.id+"_call", () -> SoundEvent.createVariableRangeEvent(id(s.id+"_call"))));
        }
        TABS.register("wild_companions", () -> CreativeModeTab.builder().title(Component.translatable("tab.forgottenisland")) // @fml
        // @fabric TABS.register("wild_companions", () -> net.fabricmc.fabric.api.itemgroup.v1.FabricItemGroup.builder().title(Component.translatable("tab.forgottenisland"))
            .icon(() -> EGGS.get(Species.BAKUNAWA).get().getDefaultInstance()).displayItems((p,o) -> {
                o.accept(GUIDE.get()); o.accept(WHISTLE.get()); o.accept(SHOWCASE.get());
                AdventureContent.creative(o);
                for (Species s: Species.values()) o.accept(EGGS.get(s).get());
            }).build());
    }
    public ForgottenIsland() { // @forge
        var bus=FMLJavaModLoadingContext.get().getModEventBus(); // @forge
    // @neo public ForgottenIsland(IEventBus bus, ModContainer container) {
        // @neo com.forgottenisland.arsenal.CrystalArmorItem.MATERIALS.register(bus); // @pre26
        AdventureContent.register(bus); // @fml
        com.forgottenisland.egg.EggContent.register(bus); // @fml
    // @fabric @Override public void onInitialize() {
        // @fabric com.forgottenisland.egg.EggContent.init();
        com.forgottenisland.arsenal.ArsenalContent.init();
        ENTITIES.register(bus); ITEMS.register(bus); SOUNDS.register(bus); TABS.register(bus); PARTICLES.register(bus); // @fml
        bus.addListener(this::attributes); // @fml
        ModLoadingContext.get().registerConfig(ModConfig.Type.SERVER, IslandConfig.SPEC); // @forge
        ModLoadingContext.get().registerConfig(ModConfig.Type.CLIENT,com.forgottenisland.adventure.AdventureClientConfig.SPEC); // @forge
        // @fabric AdventureContent.register();
        // @fabric com.forgottenisland.egg.EggContent.register();
        // @fabric ENTITIES.commit(); ITEMS.commit(); SOUNDS.commit(); TABS.commit(); PARTICLES.commit();
        // @fabric TYPES.forEach((s,t) -> net.fabricmc.fabric.api.object.builder.v1.entity.FabricDefaultAttributeRegistry.register(t.get(), IslandCreature.attributes(s)));
        // @fabric net.fabricmc.fabric.api.object.builder.v1.entity.FabricDefaultAttributeRegistry.register(AdventureContent.MANANG_BOSS.get(),com.forgottenisland.adventure.IslandBoss.attributes());
        // @fabric net.fabricmc.fabric.api.object.builder.v1.entity.FabricDefaultAttributeRegistry.register(AdventureContent.BAKUNAWA_BOSS.get(),com.forgottenisland.adventure.IslandBoss.attributes());
        IslandNetwork.register(); // @120
        MinecraftForge.EVENT_BUS.addListener(ShowcaseCommands::register); // @forge
        // @neo container.registerConfig(ModConfig.Type.SERVER, IslandConfig.SPEC); // @pre26
        // @26 container.registerConfig(ModConfig.Type.SYNCED, IslandConfig.SPEC);
        // @neo container.registerConfig(ModConfig.Type.CLIENT,com.forgottenisland.adventure.AdventureClientConfig.SPEC);
        // @neo bus.addListener(IslandNetwork::register);
        // @neo NeoForge.EVENT_BUS.addListener(ShowcaseCommands::register);
    } // @fml
    private void attributes(EntityAttributeCreationEvent event) { // @fml
        TYPES.forEach((s,t) -> event.put(t.get(), IslandCreature.attributes(s).build())); // @fml
        event.put(AdventureContent.MANANG_BOSS.get(),com.forgottenisland.adventure.IslandBoss.attributes().build()); // @fml
        event.put(AdventureContent.BAKUNAWA_BOSS.get(),com.forgottenisland.adventure.IslandBoss.attributes().build()); // @fml
        // @fabric com.forgottenisland.fabric.Gameplay.register();
    }
    public static ResourceLocation id(String path) { return new ResourceLocation(ID,path); } // @120
    // @neo public static ResourceLocation id(String path) { return ResourceLocation.fromNamespaceAndPath(ID,path); }
}
