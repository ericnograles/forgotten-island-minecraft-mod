package com.forgottenisland;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.util.Properties;
import java.util.function.Supplier;
import net.fabricmc.loader.api.FabricLoader;

/** The server owns gameplay. Clients use its mount speed and eclipse timing until disconnect. */
public final class IslandConfig {
    public record Presentation(int eclipseSeconds, double mountSpeed) {
        public Presentation {
            if (eclipseSeconds < 4 || eclipseSeconds > 30 || !Double.isFinite(mountSpeed)
                    || mountSpeed < .25 || mountSpeed > 2) throw new IllegalArgumentException("Invalid island settings");
        }
    }

    private static final Properties values = read();
    private static final Presentation local = new Presentation(
        Integer.parseInt(values.getProperty("eclipseSeconds")), Double.parseDouble(values.getProperty("mountSpeedMultiplier")));
    private static volatile Presentation current = local;
    private static final int cooldown = Integer.parseInt(values.getProperty("abilityCooldownSeconds"));
    private static final double range = Double.parseDouble(values.getProperty("abilityRange"));
    private static final boolean defense = Boolean.parseBoolean(values.getProperty("defenseDamage"));
    static {
        if (cooldown < 3 || cooldown > 120) throw new IllegalArgumentException("Cooldown requires 3 to 120 seconds");
        if (!Double.isFinite(range) || range < 2 || range > 16) throw new IllegalArgumentException("Ability range requires 2 to 16 blocks");
    }
    public static final Supplier<Integer> COOLDOWN_SECONDS = () -> cooldown;
    public static final Supplier<Integer> ECLIPSE_SECONDS = () -> current.eclipseSeconds();
    public static final Supplier<Double> MOUNT_SPEED = () -> current.mountSpeed();
    public static final Supplier<Double> ABILITY_RANGE = () -> range;
    public static final Supplier<Boolean> DEFENSE_DAMAGE = () -> defense;

    public static Presentation localSettings() { return local; }
    public static void useServerSettings(Presentation settings) { current = settings; }

    private static Properties read() {
        var values = new Properties();
        var file = FabricLoader.getInstance().getConfigDir().resolve("forgottenisland.properties");
        values.setProperty("abilityCooldownSeconds", "12");
        values.setProperty("eclipseSeconds", "12");
        values.setProperty("abilityRange", "8");
        values.setProperty("mountSpeedMultiplier", "1.0");
        values.setProperty("defenseDamage", "true");
        try {
            if (Files.exists(file)) {
                try (var input = Files.newInputStream(file)) { values.load(input); }
            } else {
                try (var output = Files.newOutputStream(file)) { values.store(output, "Forgotten Island gameplay"); }
            }
        } catch (IOException ex) { throw new UncheckedIOException(ex); }
        return values;
    }
}
