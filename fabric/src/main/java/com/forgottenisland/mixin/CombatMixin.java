package com.forgottenisland.mixin;

import com.forgottenisland.fabric.Damage;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.LivingEntity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(LivingEntity.class)
abstract class CombatMixin {
    @ModifyVariable(method="getDamageAfterArmorAbsorb", at=@At("HEAD"), argsOnly=true)
    private float forgottenisland$adjust(float original, DamageSource source, float amount) {
        var target=(LivingEntity)(Object)this;
        return target.level().isClientSide ? original : Damage.adjust(target,source,original);
    }

    @Inject(method="getDamageAfterMagicAbsorb", at=@At("RETURN"))
    private void forgottenisland$measure(DamageSource source, float amount, CallbackInfoReturnable<Float> ci) {
        var target=(LivingEntity)(Object)this;
        if(!target.level().isClientSide) Damage.report(target,ci.getReturnValueF());
    }
}
