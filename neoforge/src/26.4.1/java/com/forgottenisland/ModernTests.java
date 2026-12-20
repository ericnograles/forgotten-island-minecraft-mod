package com.forgottenisland;

import com.forgottenisland.adventure.*;
import java.util.function.Consumer;
import net.minecraft.core.registries.Registries;
import net.minecraft.gametest.framework.*;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.resources.ResourceKey;
import net.minecraft.util.ProblemReporter;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.storage.*;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.event.RegisterGameTestsEvent;
import net.neoforged.neoforge.registries.RegisterEvent;

@EventBusSubscriber(modid=ForgottenIsland.ID)
public final class ModernTests {
    private record Case(String name, int timeout, Consumer<GameTestHelper> run) {}
    private static final Case[] CASES = {
        // @cases
    };

    @SubscribeEvent public static void functions(RegisterEvent e) {
        e.register(Registries.TEST_FUNCTION, registry -> {
            for(var test:CASES)registry.register(ForgottenIsland.id(test.name),test.run);
        });
    }
    @SubscribeEvent public static void tests(RegisterGameTestsEvent e) {
        var environment=e.registerEnvironment(ForgottenIsland.id("gameplay"));
        for(var test:CASES){
            var id=ForgottenIsland.id(test.name);
            var data=new TestData<>(environment,ForgottenIsland.id("empty"),test.timeout,0,true);
            e.registerTest(id,new FunctionGameTestInstance(ResourceKey.create(Registries.TEST_FUNCTION,id),data));
        }
    }
    public static CompoundTag save(Entity entity) {
        var tag=TagValueOutput.createWithContext(ProblemReporter.DISCARDING,entity.registryAccess());
        entity.saveWithoutId(tag);
        return tag.buildResult();
    }
    public static ValueInput read(Level level,CompoundTag tag) {
        return TagValueInput.create(ProblemReporter.DISCARDING,level.registryAccess(),tag);
    }
}
