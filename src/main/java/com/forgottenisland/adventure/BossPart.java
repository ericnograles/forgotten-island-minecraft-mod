package com.forgottenisland.adventure;

import net.minecraft.nbt.CompoundTag;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.*;
import net.minecraftforge.entity.PartEntity;

/** Server-routed multipart hit regions; no independent saves, AI or item drops. */
public final class BossPart extends PartEntity<IslandBoss> { // @fml
// @fabric public final class BossPart extends Entity {
    // @fabric private final IslandBoss parent;
    // @fabric public IslandBoss getParent(){return parent;}
    private final EntityDimensions size;
    public final boolean weak;
    public BossPart(IslandBoss parent,float width,float height,boolean weak) {
        super(parent);size=EntityDimensions.scalable(width,height);this.weak=weak;refreshDimensions(); // @fml
        // @fabric super(parent.getType(),parent.level());this.parent=parent;size=EntityDimensions.scalable(width,height);this.weak=weak;refreshDimensions();
    }
    @Override protected void defineSynchedData() {} // @120
    // @neo @Override protected void defineSynchedData(net.minecraft.network.syncher.SynchedEntityData.Builder builder) {}
    @Override protected void readAdditionalSaveData(CompoundTag tag) {} // @pre26
    @Override protected void addAdditionalSaveData(CompoundTag tag) {} // @pre26
    // @26 @Override protected void readAdditionalSaveData(net.minecraft.world.level.storage.ValueInput tag) {}
    // @26 @Override protected void addAdditionalSaveData(net.minecraft.world.level.storage.ValueOutput tag) {}
    @Override public EntityDimensions getDimensions(Pose pose){return size==null?EntityDimensions.fixed(1,1):size;}
    void place(net.minecraft.world.phys.Vec3 at){
        setPos(at);
        setBoundingBox(size.scale((float)getParent().sizeFactor()).makeBoundingBox(at));
    }
    @Override public boolean isPickable(){return getParent().stage()==EncounterState.Stage.COMBAT || getParent().awaitingMoonStrike();}
    @Override public boolean canBeCollidedWith(){return getParent().stage()==EncounterState.Stage.COMBAT;} // @pre26
    @Override public boolean hurt(DamageSource source,float amount){return getParent().hurtPart(source,amount,weak);} // @pre26
    @Override public boolean is(Entity other){return this==other||getParent()==other;} // @pre26
    // @26 @Override public boolean canBeCollidedWith(Entity other){return getParent().stage()==EncounterState.Stage.COMBAT;}
    // @26 @Override public boolean hurtServer(net.minecraft.server.level.ServerLevel damageLevel,DamageSource source,float amount){return getParent().hurtPart(source,amount,weak);}
    // @26 @Override public Entity getGraphRoot(){return getParent().getGraphRoot();}
    @Override public boolean shouldBeSaved(){return false;}
}
