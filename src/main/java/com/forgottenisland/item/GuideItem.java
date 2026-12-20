package com.forgottenisland.item;
import com.forgottenisland.client.ClientHooks;
import net.minecraft.world.*;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.*;
import net.minecraft.world.level.Level;

public class GuideItem extends Item {
    public GuideItem() {super(new Properties().stacksTo(1).rarity(Rarity.UNCOMMON));} // @pre26
    @Override public InteractionResultHolder<ItemStack> use(Level l,Player p,InteractionHand hand) { // @pre26
    // @26 public GuideItem() {super(com.forgottenisland.Platform.item("creature_guide").stacksTo(1).rarity(Rarity.UNCOMMON));}
    // @26 @Override public InteractionResult use(Level l,Player p,InteractionHand hand) {
        if(l.isClientSide) ClientHooks.openGuide();
        return InteractionResultHolder.sidedSuccess(p.getItemInHand(hand),l.isClientSide); // @pre26
        // @26 return InteractionResult.SUCCESS;
    }
}
