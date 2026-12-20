package com.forgottenisland.adventure;

import java.io.*;
import java.nio.file.Files;
import java.util.concurrent.atomic.AtomicReference;
import net.fabricmc.loader.api.FabricLoader;

public final class AdventureClientConfig {
    public enum Cinematics { FULL, REDUCED, OFF }
    private static final java.nio.file.Path FILE=FabricLoader.getInstance().getConfigDir().resolve("forgottenisland-cinematics.txt");
    public static final AtomicReference<Cinematics> CINEMATICS=new AtomicReference<>(Cinematics.FULL);
    public static final AdventureClientConfig SPEC=new AdventureClientConfig();
    private AdventureClientConfig(){
        try{
            if(Files.exists(FILE))CINEMATICS.set(Cinematics.valueOf(Files.readString(FILE).trim()));
        }catch(IOException ex){throw new UncheckedIOException(ex);}
    }
    public void save(){
        try{Files.writeString(FILE,CINEMATICS.get().name()+"\n");}
        catch(IOException ex){throw new UncheckedIOException(ex);}
    }
}
