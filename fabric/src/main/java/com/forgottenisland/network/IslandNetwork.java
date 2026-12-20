package com.forgottenisland.network;

import com.forgottenisland.ForgottenIsland;
import com.forgottenisland.IslandConfig;
import com.forgottenisland.entity.IslandCreature;
import net.fabricmc.fabric.api.networking.v1.*;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;

public final class IslandNetwork {
    public static final ResourceLocation ABILITY=ForgottenIsland.id("ability");
    public static final ResourceLocation RIDE=ForgottenIsland.id("ride");
    public static final ResourceLocation MOONRISE=ForgottenIsland.id("moonrise");
    public static final ResourceLocation SETTINGS=ForgottenIsland.id("settings");
    public record Request(int entityId, boolean secondary){}
    public record Ride(int vertical){}

    public static void register(){
        var settings = IslandConfig.localSettings();
        ServerPlayConnectionEvents.JOIN.register((handler, sender, server) -> {
            var packet = PacketByteBufs.create();
            packet.writeVarInt(settings.eclipseSeconds()).writeDouble(settings.mountSpeed());
            sender.sendPacket(SETTINGS, packet);
        });
        ServerPlayNetworking.registerGlobalReceiver(ABILITY,(server,player,handler,buffer,response)->{
            int id=buffer.readVarInt();
            boolean secondary=buffer.readBoolean();
            server.execute(()->{
                if(player.isAlive()&&!player.isSpectator()&&player.level().getEntity(id) instanceof IslandCreature pet)
                    pet.requestAbility(player,secondary);
            });
        });
        ServerPlayNetworking.registerGlobalReceiver(RIDE,(server,player,handler,buffer,response)->{
            int vertical=buffer.readByte();
            server.execute(()->{
                if(player.isAlive()&&player.getVehicle() instanceof IslandCreature pet && pet.isOwnedBy(player))
                    pet.setRideInput(vertical);
            });
        });
    }
    public static void sendToServer(Request request){
        var buffer=PacketByteBufs.create();
        buffer.writeVarInt(request.entityId()).writeBoolean(request.secondary());
        net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking.send(ABILITY,buffer);
    }
    public static void sendToServer(Ride ride){
        var buffer=PacketByteBufs.create();
        buffer.writeByte(ride.vertical());
        net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking.send(RIDE,buffer);
    }
    public static void showMoonrise(ServerPlayer player){
        ServerPlayNetworking.send(player,MOONRISE,PacketByteBufs.empty());
    }
}
