package com.forgottenisland.network;

import com.forgottenisland.ForgottenIsland;
import com.forgottenisland.entity.IslandCreature;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;

/** NeoForge handlers run on the game thread. Keep the player and ownership checks server-side. */
public final class IslandNetwork {
    public static void showMoonrise(net.minecraft.server.level.ServerPlayer player) {
        net.neoforged.neoforge.network.PacketDistributor.sendToPlayer(player, new Moonrise());
    }
    public static void sendToServer(CustomPacketPayload message) {
        net.neoforged.neoforge.network.PacketDistributor.sendToServer(message); // @pre26
        // @26 net.neoforged.neoforge.client.network.ClientPacketDistributor.sendToServer(message);
    }
    public record Request(int entityId, boolean secondary) implements CustomPacketPayload {
        static final Type<Request> TYPE = new Type<>(ForgottenIsland.id("ability"));
        public Type<Request> type() { return TYPE; }
    }
    public record Ride(int vertical) implements CustomPacketPayload {
        static final Type<Ride> TYPE = new Type<>(ForgottenIsland.id("ride"));
        public Type<Ride> type() { return TYPE; }
    }
    public record Moonrise() implements CustomPacketPayload {
        static final Type<Moonrise> TYPE = new Type<>(ForgottenIsland.id("moonrise"));
        public Type<Moonrise> type() { return TYPE; }
    }
    public static void register(RegisterPayloadHandlersEvent event) {
        var registrar = event.registrar("2");
        registrar.playToServer(Request.TYPE, StreamCodec.composite(
                ByteBufCodecs.VAR_INT, Request::entityId, ByteBufCodecs.BOOL, Request::secondary, Request::new),
            (request, context) -> {
                var player = context.player();
                if (player.isAlive() && !player.isSpectator()
                        && player.level().getEntity(request.entityId()) instanceof IslandCreature creature)
                    creature.requestAbility(player, request.secondary());
            });
        registrar.playToServer(Ride.TYPE, StreamCodec.composite(ByteBufCodecs.VAR_INT, Ride::vertical, Ride::new),
            (ride, context) -> {
                var player = context.player();
                if (player.isAlive() && player.getVehicle() instanceof IslandCreature creature && creature.isOwnedBy(player))
                    creature.setRideInput(ride.vertical());
            });
        registrar.playToClient(Moonrise.TYPE, StreamCodec.unit(new Moonrise()),
            (message, context) -> com.forgottenisland.client.MoonriseScreen.show());
    }
}
