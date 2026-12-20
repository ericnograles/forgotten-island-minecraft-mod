package com.forgottenisland.fabric;

import com.forgottenisland.adventure.CrystalSwordDamage;
import com.forgottenisland.arsenal.CrystalArmorProtection;
import java.util.Map;
import java.util.WeakHashMap;
import java.util.function.Consumer;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.LivingEntity;

/** Adapt the two armor/weapon corrections at the entrance to vanilla damage reduction. */
public final class Damage {
    private final LivingEntity target;
    private final DamageSource source;
    private float amount;
    private Damage(LivingEntity target, DamageSource source, float amount) {
        this.target=target;
        this.source=source;
        this.amount=amount;
    }
    public LivingEntity getEntity(){return target;}
    public DamageSource getSource(){return source;}
    public float getAmount(){return amount;}
    public void setAmount(float amount){this.amount=amount;}

    public static float adjust(LivingEntity target, DamageSource source, float amount) {
        var hit = new Damage(target, source, amount);
        CrystalSwordDamage.correctAttributeCap(hit);
        CrystalArmorProtection.protect(hit);
        return hit.amount;
    }

    // Scoped test observers measure damage before a small target's health clips the result.
    private static final Map<LivingEntity,Consumer<Float>> observers = new WeakHashMap<>();
    public static Runnable observe(LivingEntity target, Consumer<Float> listener) {
        observers.put(target,listener);
        return () -> observers.remove(target);
    }
    public static void report(LivingEntity target, float amount) {
        var observer = observers.get(target);
        if (observer != null) observer.accept(amount);
    }
}
