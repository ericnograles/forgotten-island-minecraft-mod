package com.forgottenisland.fabric;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.function.Supplier;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;

/** Queue shared definitions until Fabric's initializer, then publish them in dependency order. */
public final class Registration<T> {
    private final Registry<T> registry;
    private final String namespace;
    private final List<Runnable> pending = new ArrayList<>();

    private Registration(Registry<T> registry, String namespace) {
        this.registry = registry;
        this.namespace = namespace;
    }

    @SuppressWarnings("unchecked")
    public static <T> Registration<T> create(ResourceKey<? extends Registry<T>> key, String namespace) {
        return new Registration<>((Registry<T>)Objects.requireNonNull(BuiltInRegistries.REGISTRY.get(key.location())), namespace);
    }

    public <V extends T> Supplier<V> register(String path, Supplier<V> factory) {
        var id = new ResourceLocation(namespace, path);
        class Entry implements Supplier<V> {
            V value;
            public V get() { return Objects.requireNonNull(value, id::toString); }
        }
        var entry = new Entry();
        pending.add(() -> entry.value = Registry.register(registry, id, factory.get()));
        return entry;
    }
    public void commit() {
        pending.forEach(Runnable::run);
        pending.clear();
    }
}
