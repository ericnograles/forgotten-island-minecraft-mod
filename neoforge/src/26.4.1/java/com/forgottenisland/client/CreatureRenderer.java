package com.forgottenisland.client;
import com.forgottenisland.ForgottenIsland;
import com.forgottenisland.entity.*;
import net.minecraft.client.renderer.entity.*;
import net.minecraft.client.renderer.culling.Frustum;
import net.minecraft.resources.Identifier;

public class CreatureRenderer extends MobRenderer<IslandCreature,CreatureState,CreatureModel> {
    public CreatureRenderer(EntityRendererProvider.Context context,Species s) {
        super(context,new CreatureModel(context.bakeLayer(CreatureModel.layer(s))),s.width*.4f);
    }
    @Override public Identifier getTextureLocation(CreatureState entity) {return ForgottenIsland.id("textures/entity/"+entity.species.id+".png");}
    @Override public CreatureState createRenderState(){return new CreatureState();}
    @Override public void extractRenderState(IslandCreature e,CreatureState state,float partial) {
        super.extractRenderState(e,state,partial);
        state.species=e.species;
        state.activeTicks=e.activeTicks();
        state.reactionTicks=e.reactionTicks;
        state.isOrderedToSit=e.isOrderedToSit();
        state.turn=e.getYRot()-e.yRotO;
        state.flying=e.flying();
        state.transformed=e.transformed();
        state.variant=e.variant();
    }
    @Override public boolean shouldRender(IslandCreature e,Frustum f,double x,double y,double z,float partial) {
        return f.isVisible(e.getBoundingBox().inflate(e.species==Species.BAKUNAWA?12:4));
    }
}

final class CreatureState extends net.minecraft.client.renderer.entity.state.LivingEntityRenderState {
    Species species;
    int activeTicks, reactionTicks, variant;
    float turn;
    boolean isOrderedToSit, flying, transformed;
    int activeTicks(){return activeTicks;}
    boolean isOrderedToSit(){return isOrderedToSit;}
    boolean isInWater(){return isInWater;}
    boolean flying(){return flying;}
    boolean transformed(){return transformed;}
    int variant(){return variant;}
}
