package net.hfl.panel.plugin;

public record PluginMeta(
        String id,
        String name,
        String version,
        String author,
        String description,
        PluginRuntime runtime,
        String[] dependencies
) {
    public enum PluginRuntime {
        JAVA_SPI,
        WASM,
        LUA,
        JAVASCRIPT,
        PYTHON,
        SOURCEPAWN
    }
}
