package com.forgottenisland.adventure;

import java.util.UUID;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.Difficulty;
import net.minecraft.world.level.GameType;

/** Real damage and dimension transfers without a connected Minecraft client. */
final class TestPlayers {
    private TestPlayers() {}
    static ServerPlayer player(ServerLevel level,String name){
        level.getServer().setDifficulty(Difficulty.NORMAL,true);
        var p=new ServerPlayer(level.getServer(),level,new com.mojang.authlib.GameProfile(UUID.randomUUID(),name));
        p.connection=new net.minecraft.server.network.ServerGamePacketListenerImpl(level.getServer(),new net.minecraft.network.Connection(net.minecraft.network.protocol.PacketFlow.SERVERBOUND),p){
            @Override public void send(net.minecraft.network.protocol.Packet<?> packet){}
            @Override public void send(net.minecraft.network.protocol.Packet<?> packet,net.minecraft.network.PacketSendListener listener){}
        };
        p.setGameMode(GameType.SURVIVAL);p.setNoGravity(true);p.setPos(0,180,0);
        // Wait out login invulnerability.
        for(int i=0;i<65;i++){p.tick();p.doTick();}p.invulnerableTime=0;return p;
    }
}
