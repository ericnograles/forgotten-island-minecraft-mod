package com.forgottenisland.adventure;

import java.util.function.Supplier;
import com.forgottenisland.ForgottenIsland;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceKey;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.world.item.*;
import net.minecraft.world.level.Level;
import net.minecraft.world.entity.*;
import net.minecraft.world.level.block.*;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.registries.*;

public final class AdventureContent {
    public static final ResourceKey<Level> ISLAND = ResourceKey.create(Registries.DIMENSION,ForgottenIsland.id("forgotten_island"));
    public static final ResourceKey<Level> HIGHLANDS=ResourceKey.create(Registries.DIMENSION,ForgottenIsland.id("highlands"));
    private static final DeferredRegister<com.mojang.serialization.Codec<? extends net.minecraft.world.level.chunk.ChunkGenerator>> GENERATORS=DeferredRegister.create(Registries.CHUNK_GENERATOR,ForgottenIsland.ID); // @120
    // @neo private static final DeferredRegister<com.mojang.serialization.MapCodec<? extends net.minecraft.world.level.chunk.ChunkGenerator>> GENERATORS=DeferredRegister.create(Registries.CHUNK_GENERATOR,ForgottenIsland.ID);
    static { GENERATORS.register("mountains",()->MountainGenerator.CODEC); GENERATORS.register("lunar_craters", () -> LunarGenerator.CODEC); }
    public static final ResourceKey<Level> MOON = ResourceKey.create(Registries.DIMENSION, ForgottenIsland.id("moon"));
    public static final Supplier<Item> MOON_ROCKET = ForgottenIsland.ITEMS.register("moon_rocket", MoonRocketItem::new);
    public static final Supplier<EntityType<MoonRocket>> ROCKET = ForgottenIsland.ENTITIES.register("moon_rocket",
        () -> EntityType.Builder.<MoonRocket>of(MoonRocket::new, MobCategory.MISC).sized(1.5f, 2.4f) // @fml
            .clientTrackingRange(10).updateInterval(1).fireImmune().build("forgottenisland:moon_rocket")); // @fml // @pre26
        // @fabric () -> net.fabricmc.fabric.api.object.builder.v1.entity.FabricEntityTypeBuilder.<MoonRocket>create(MobCategory.MISC, MoonRocket::new).dimensions(net.minecraft.world.entity.EntityDimensions.scalable(1.5f, 2.4f))
            // @fabric .trackRangeChunks(10).trackedUpdateRate(1).fireImmune().build());
            // @26 .clientTrackingRange(10).updateInterval(1).fireImmune().build(com.forgottenisland.Platform.entity("moon_rocket")));
    public static final ResourceKey<Level> STOMACH = ResourceKey.create(Registries.DIMENSION,ForgottenIsland.id("bakunawa_interior"));
    public static final DeferredRegister<Block> BLOCKS=DeferredRegister.create(Registries.BLOCK,ForgottenIsland.ID);
    private static BlockBehaviour.Properties like(Block block) {
        return BlockBehaviour.Properties.copy(block); // @120
        // @neo return BlockBehaviour.Properties.ofFullCopy(block);
    }
    public static final Supplier<Block> PAROL_STONE=BLOCKS.register("parol_stone",()->new StarFrameBlock(like(Blocks.STONE_BRICKS).strength(2).lightLevel(s->7))); // @pre26
    public static final Supplier<Block> STAR_PORTAL=BLOCKS.register("star_portal",()->new StarPortalBlock(like(Blocks.NETHER_PORTAL).strength(-1,3600000).lightLevel(s->15).noCollission().noLootTable())); // @pre26
    public static final Supplier<Block> PAROL=BLOCKS.register("parol_lantern",()->new Block(like(Blocks.SEA_LANTERN).strength(1).lightLevel(s->15))); // @pre26
    public static final Supplier<Block> TISSUE=BLOCKS.register("stomach_tissue",()->new Block(like(Blocks.NETHER_WART_BLOCK).strength(-1,3600000).lightLevel(s->5).noLootTable())); // @pre26
    public static final Supplier<Block> STOMACH_CRYSTAL=BLOCKS.register("stomach_crystal",()->new Block(like(Blocks.AMETHYST_BLOCK).strength(.8f,3600000).lightLevel(s->15).noLootTable())); // @pre26
    // @26 public static final Supplier<Block> PAROL_STONE=BLOCKS.register("parol_stone",()->new StarFrameBlock(like(Blocks.STONE_BRICKS).setId(com.forgottenisland.Platform.block("parol_stone")).strength(2).lightLevel(s->7)));
    // @26 public static final Supplier<Block> STAR_PORTAL=BLOCKS.register("star_portal",()->new StarPortalBlock(like(Blocks.NETHER_PORTAL).setId(com.forgottenisland.Platform.block("star_portal")).strength(-1,3600000).lightLevel(s->15).noCollision().noLootTable()));
    // @26 public static final Supplier<Block> PAROL=BLOCKS.register("parol_lantern",()->new Block(like(Blocks.SEA_LANTERN).setId(com.forgottenisland.Platform.block("parol_lantern")).strength(1).lightLevel(s->15)));
    // @26 public static final Supplier<Block> TISSUE=BLOCKS.register("stomach_tissue",()->new Block(like(Blocks.NETHER_WART_BLOCK).setId(com.forgottenisland.Platform.block("stomach_tissue")).strength(-1,3600000).lightLevel(s->5).noLootTable()));
    // @26 public static final Supplier<Block> STOMACH_CRYSTAL=BLOCKS.register("stomach_crystal",()->new Block(like(Blocks.AMETHYST_BLOCK).setId(com.forgottenisland.Platform.block("stomach_crystal")).strength(.8f,3600000).lightLevel(s->15).noLootTable()));
    public static final Supplier<Item> PAROL_ITEM=ForgottenIsland.ITEMS.register("parol_stone",ParolStoneItem::new);
    public static final Supplier<Item> STAR_NECKLACE=ForgottenIsland.ITEMS.register("star_necklace",StarNecklaceItem::new);
    public static final Supplier<Item> LANTERN_ITEM=ForgottenIsland.ITEMS.register("parol_lantern",()->new BlockItem(PAROL.get(),new Item.Properties())); // @pre26
    // @26 public static final Supplier<Item> LANTERN_ITEM=ForgottenIsland.ITEMS.register("parol_lantern",()->new BlockItem(PAROL.get(),com.forgottenisland.Platform.item("parol_lantern").useBlockDescriptionPrefix()));
    public static final Supplier<SoundEvent> FESTIVAL=ForgottenIsland.SOUNDS.register("festival_ambience",()->SoundEvent.createVariableRangeEvent(ForgottenIsland.id("festival_ambience")));
    public static final Supplier<SoundEvent> BOSS_WARNING=sound("boss_warning"),SHRIEK=sound("manang_shriek"),BOSS_IMPACT=sound("boss_impact"),MOON_DEVOUR=sound("moon_devour"),BOSS_RELEASE=sound("boss_release"),WEAKPOINT=sound("weakpoint");
    public static final Supplier<SoundEvent> CAVE_AMBIENCE=sound("cave_ambience"),MOUNTAIN_AMBIENCE=sound("mountain_ambience"),COAST_AMBIENCE=sound("coast_ambience");
    public static final Supplier<SoundEvent> BAKUNAWA_ROAR=sound("bakunawa_roar");
    public static final Supplier<EntityType<IslandBoss>> MANANG_BOSS=boss(BossKind.MANANG),BAKUNAWA_BOSS=boss(BossKind.BAKUNAWA);
    public static final java.util.List<Supplier<Item>> BOSS_EGGS=java.util.List.of(
        ForgottenIsland.ITEMS.register("bakunawa_boss_spawn_egg",()->new BossEggItem(BossKind.BAKUNAWA,false)), // @pre26
        ForgottenIsland.ITEMS.register("phase_two_bakunawa_boss_spawn_egg",()->new BossEggItem(BossKind.BAKUNAWA,true)), // @pre26
        ForgottenIsland.ITEMS.register("manang_boss_spawn_egg",()->new BossEggItem(BossKind.MANANG,false)), // @pre26
        ForgottenIsland.ITEMS.register("separated_manang_boss_spawn_egg",()->new BossEggItem(BossKind.MANANG,true))); // @pre26
        // @26 ForgottenIsland.ITEMS.register("bakunawa_boss_spawn_egg",()->new BossEggItem("bakunawa_boss_spawn_egg",BossKind.BAKUNAWA,false)),
        // @26 ForgottenIsland.ITEMS.register("phase_two_bakunawa_boss_spawn_egg",()->new BossEggItem("phase_two_bakunawa_boss_spawn_egg",BossKind.BAKUNAWA,true)),
        // @26 ForgottenIsland.ITEMS.register("manang_boss_spawn_egg",()->new BossEggItem("manang_boss_spawn_egg",BossKind.MANANG,false)),
        // @26 ForgottenIsland.ITEMS.register("separated_manang_boss_spawn_egg",()->new BossEggItem("separated_manang_boss_spawn_egg",BossKind.MANANG,true)));
    private static Supplier<SoundEvent> sound(String id){return ForgottenIsland.SOUNDS.register(id,()->SoundEvent.createVariableRangeEvent(ForgottenIsland.id(id)));}
    private static Supplier<EntityType<IslandBoss>> boss(BossKind kind) {
        return ForgottenIsland.ENTITIES.register(kind.id,()->EntityType.Builder.<IslandBoss>of((t,l)->new IslandBoss(t,l,kind),MobCategory.MONSTER) // @fml
            .sized(kind==BossKind.MANANG?2.5f:8,kind==BossKind.MANANG?4.8f:8).fireImmune().clientTrackingRange(16).updateInterval(1).build(ForgottenIsland.ID+":"+kind.id)); // @fml // @pre26
        // @fabric return ForgottenIsland.ENTITIES.register(kind.id,()->net.fabricmc.fabric.api.object.builder.v1.entity.FabricEntityTypeBuilder.<IslandBoss>create(MobCategory.MONSTER, (t,l)->new IslandBoss(t,l,kind))
            // @fabric .dimensions(net.minecraft.world.entity.EntityDimensions.scalable(kind==BossKind.MANANG?2.5f:8,kind==BossKind.MANANG?4.8f:8)).fireImmune().trackRangeChunks(16).trackedUpdateRate(1).build());
            // @26 .sized(kind==BossKind.MANANG?2.5f:8,kind==BossKind.MANANG?4.8f:8).fireImmune().clientTrackingRange(16).updateInterval(1).build(com.forgottenisland.Platform.entity(kind.id)));
    }
    public static final Supplier<Item> CRYSTAL_SWORD=ForgottenIsland.ITEMS.register("crystal_sword",CrystalSwordItem::new);
    public static final Supplier<Item> MANANG_WINGS=ForgottenIsland.ITEMS.register("manang_wings",ManangWingsItem::new);
    public static final Supplier<Item> BAKUNAWA_SKULL=ForgottenIsland.ITEMS.register("bakunawa_skull",()->new Item(new Item.Properties().stacksTo(1).fireResistant().rarity(Rarity.EPIC))); // @pre26
    // @26 public static final Supplier<Item> BAKUNAWA_SKULL=ForgottenIsland.ITEMS.register("bakunawa_skull",()->new Item(com.forgottenisland.Platform.item("bakunawa_skull").stacksTo(1).fireResistant().rarity(Rarity.EPIC)));
    public static void register(IEventBus bus) { BLOCKS.register(bus); GENERATORS.register(bus); } // @fml
    // @fabric public static void register() { BLOCKS.commit(); GENERATORS.commit(); }
    public static void creative(net.minecraft.world.item.CreativeModeTab.Output out) {
        out.accept(STAR_NECKLACE.get());out.accept(PAROL_ITEM.get());out.accept(LANTERN_ITEM.get());
        out.accept(MANANG_WINGS.get());out.accept(CRYSTAL_SWORD.get());out.accept(BAKUNAWA_SKULL.get());
        for(var egg:BOSS_EGGS)out.accept(egg.get());
        com.forgottenisland.arsenal.ArsenalContent.creative(out);
    }
    private AdventureContent() {}
}
