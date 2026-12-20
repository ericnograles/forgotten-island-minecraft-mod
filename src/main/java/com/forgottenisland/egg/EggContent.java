package com.forgottenisland.egg;

import java.util.function.Supplier;
import net.minecraft.core.registries.Registries;
import com.forgottenisland.ForgottenIsland;
import com.forgottenisland.adventure.AdventureContent;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraftforge.registries.*;
import net.minecraftforge.eventbus.api.IEventBus;

public final class EggContent {
    public static final Supplier<Block> EGG=AdventureContent.BLOCKS.register("bakunawa_egg",BakunawaEggBlock::new);
    public static final DeferredRegister<BlockEntityType<?>> ENTITIES=DeferredRegister.create(Registries.BLOCK_ENTITY_TYPE,ForgottenIsland.ID);
    public static final Supplier<BlockEntityType<BakunawaEggEntity>> EGG_ENTITY=ENTITIES.register("bakunawa_egg",()->BlockEntityType.Builder.of(BakunawaEggEntity::new,EGG.get()).build(null)); // @pre26
    // @26 public static final Supplier<BlockEntityType<BakunawaEggEntity>> EGG_ENTITY=ENTITIES.register("bakunawa_egg",()->new BlockEntityType<>(BakunawaEggEntity::new,EGG.get()));
    public static void register(IEventBus bus){ENTITIES.register(bus);} // @fml
    // @fabric public static void register(){ENTITIES.commit();}
    // @fabric public static void init(){}
    private EggContent(){}
}
