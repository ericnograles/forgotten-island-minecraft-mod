package com.forgottenisland.client;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.world.BossEvent;
import net.minecraft.world.level.material.FogType;

/** Fog values and the active boss bar at the vanilla rendering hooks. */
public final class Atmosphere {
    private float r,g,b,near,far;
    private FogType type;
    private boolean changed;
    public Atmosphere(float r,float g,float b){this.r=r;this.g=g;this.b=b;}
    public Atmosphere(FogType type,float near,float far){this.type=type;this.near=near;this.far=far;}
    public float getRed(){return r;}
    public float getGreen(){return g;}
    public float getBlue(){return b;}
    void setRed(float v){r=v;}
    void setGreen(float v){g=v;}
    void setBlue(float v){b=v;}
    FogType getType(){return type;}
    public float getNearPlaneDistance(){return near;}
    public float getFarPlaneDistance(){return far;}
    void setNearPlaneDistance(float v){near=v;}
    void setFarPlaneDistance(float v){far=v;}
    void setCanceled(boolean value){changed=value;}
    public boolean changed(){return changed;}

    public static final class Bar {
        private final GuiGraphics graphics;
        private final BossEvent event;
        private final int y;
        private int increment;
        private boolean drawn;
        public Bar(GuiGraphics graphics,BossEvent event,int y){this.graphics=graphics;this.event=event;this.y=y;}
        GuiGraphics getGuiGraphics(){return graphics;}
        BossEvent getBossEvent(){return event;}
        int getY(){return y;}
        void setIncrement(int value){increment=value;}
        void setCanceled(boolean value){drawn=value;}
        public int height(){return drawn?increment:0;}
    }
}
