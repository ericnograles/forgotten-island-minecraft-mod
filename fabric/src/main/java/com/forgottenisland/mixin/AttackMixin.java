package com.forgottenisland.mixin;

import com.forgottenisland.adventure.CrystalSwordDamage;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(Player.class)
abstract class AttackMixin {
    @Inject(method="attack",at=@At("HEAD"))
    private void forgottenisland$sword(Entity target, CallbackInfo ci) {
        CrystalSwordDamage.attack((Player)(Object)this,target);
    }
}
