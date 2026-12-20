package com.forgottenisland.fabric;

import com.forgottenisland.adventure.*;
import java.util.Map;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.Level;

/** Each level owns its multipart lookup. Parts move with the actor and never save or tick separately. */
public interface BossIndex {
    Map<Integer,BossPart> forgottenisland$parts();
    static void add(Entity entity, Level level) {
        if(entity instanceof IslandBoss boss) {
            var parts=((BossIndex)level).forgottenisland$parts();
            for(var part:boss.getParts())parts.put(part.getId(),part);
        }
    }
    static void remove(Entity entity, Level level) {
        if(entity instanceof IslandBoss boss) {
            var parts=((BossIndex)level).forgottenisland$parts();
            for(var part:boss.getParts())parts.remove(part.getId(),part);
        }
    }
}
