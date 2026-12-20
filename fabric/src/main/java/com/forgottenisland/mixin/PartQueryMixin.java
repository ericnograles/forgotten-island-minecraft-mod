package com.forgottenisland.mixin;

import com.forgottenisland.adventure.BossPart;
import com.forgottenisland.fabric.BossIndex;
import java.util.*;
import java.util.function.Predicate;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.AABB;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(Level.class)
abstract class PartQueryMixin implements BossIndex {
    @Unique private final Map<Integer,BossPart> forgottenisland$parts = new HashMap<>();
    @Override public Map<Integer,BossPart> forgottenisland$parts(){return forgottenisland$parts;}

    @Inject(method="getEntities(Lnet/minecraft/world/entity/Entity;Lnet/minecraft/world/phys/AABB;Ljava/util/function/Predicate;)Ljava/util/List;", at=@At("RETURN"))
    private void forgottenisland$boxes(Entity except, AABB area, Predicate<? super Entity> filter, CallbackInfoReturnable<List<Entity>> ci) {
        for(var part:forgottenisland$parts.values()) {
            if(!part.is(except)&&!part.getParent().isRemoved()&&area.intersects(part.getBoundingBox())&&filter.test(part))
                ci.getReturnValue().add(part);
        }
    }
}
