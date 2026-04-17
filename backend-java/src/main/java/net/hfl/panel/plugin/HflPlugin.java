package net.hfl.panel.plugin;

import java.util.Map;

public interface HflPlugin {

    PluginMeta getMeta();

    void onEnable(PluginContext context);

    void onDisable();

    default void onConfigChange(Map<String, Object> newConfig) {}
}
