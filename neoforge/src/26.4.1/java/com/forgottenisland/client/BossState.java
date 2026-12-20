package com.forgottenisland.client;

import com.forgottenisland.adventure.*;
import net.minecraft.client.renderer.block.BlockModelRenderState;
import net.minecraft.client.renderer.block.BlockModelResolver;
import net.minecraft.client.renderer.entity.TntRenderer;
import net.minecraft.client.renderer.entity.state.LivingEntityRenderState;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.phys.Vec3;

/** Capture each attack at the same partial tick as the actor. Never retain a live level in a draw command. */
final class BossState extends LivingEntityRenderState {
    BossKind kind;
    EncounterState.Stage stage;
    int clock, localClock, phase, attack, hurtTime;
    boolean exposed, warded, lunar, lightning;
    float rotation, separation, partial;
    double sizeFactor;
    Vec3 upperOffset, position, head, mouth, origin, beamEnd;
    final Vec3[] body=new Vec3[10], tentacles=new Vec3[5], strikes=new Vec3[3], projectiles=new Vec3[3];
    final BlockModelRenderState primary=new BlockModelRenderState(), tip=new BlockModelRenderState();

    void extract(IslandBoss boss, float partialTick, BlockModelResolver models) {
        partial=partialTick;
        kind=boss.kind;
        stage=boss.stage();
        clock=boss.clock();
        localClock=boss.localClock();
        phase=boss.phase();
        attack=boss.attack();
        hurtTime=boss.hurtTime;
        exposed=boss.exposed();
        rotation=boss.getYRot();
        if(kind==BossKind.MANANG){
            separation=boss.separation();
            upperOffset=boss.upperOffset();
            return;
        }
        lightning=AdventureClientConfig.CINEMATICS.get()==AdventureClientConfig.Cinematics.FULL;
        warded=boss.warded();
        lunar=boss.lunar();
        sizeFactor=boss.sizeFactor();
        position=boss.position();
        origin=boss.origin();
        mouth=boss.mouth();
        head=boss.headPoint(partial);
        for(int i=0;i<body.length;i++)body[i]=boss.bodyPoint(i,partial);
        if(stage!=EncounterState.Stage.COMBAT)return;
        switch(attack){
            case 1 -> {
                for(int i=0;i<tentacles.length;i++)tentacles[i]=boss.tentaclePoint(i);
                update(models,primary,Blocks.CRIMSON_HYPHAE);
                update(models,tip,Blocks.SHROOMLIGHT);
            }
            case 2,7,12 -> {
                beamEnd=boss.beamEnd();
                if(attack!=12&&localClock<60)update(models,primary,Blocks.SEA_LANTERN);
            }
            case 3,6 -> {
                for(int i=0;i<projectiles.length;i++)projectiles[i]=boss.projectilePoint(i,localClock+partial,attack==3);
                update(models,primary,attack==3?Blocks.END_STONE:Blocks.MAGMA_BLOCK);
            }
            case 11 -> { for(int i=0;i<strikes.length;i++)strikes[i]=boss.strikePoint(i); }
        }
    }
    private void update(BlockModelResolver resolver, BlockModelRenderState state, Block block){
        resolver.update(state,block.defaultBlockState(),TntRenderer.BLOCK_DISPLAY_CONTEXT);
    }

    // Model accessors match the living actor on the earlier render API.
    int clock(){return clock;}
    int localClock(){return localClock;}
    int phase(){return phase;}
    int attack(){return attack;}
    EncounterState.Stage stage(){return stage;}
    boolean exposed(){return exposed;}
    boolean warded(){return warded;}
    boolean lunar(){return lunar;}
    double sizeFactor(){return sizeFactor;}
    float separation(){return separation;}
    float getYRot(){return rotation;}
    Vec3 upperOffset(){return upperOffset;}
    Vec3 position(){return position;}
    Vec3 headPoint(float partial){return head;}
    Vec3 bodyPoint(int index,float partial){return body[index];}
}
