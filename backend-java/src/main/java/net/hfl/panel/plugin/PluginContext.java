package net.hfl.panel.plugin;

import org.springframework.context.ApplicationContext;
import java.nio.file.Path;
import java.util.Map;

public class PluginContext {

    private final String pluginId;
    private final Path dataDir;
    private final ApplicationContext appContext;
    private final PluginEventBus eventBus;
    private Map<String, Object> config;

    public PluginContext(String pluginId, Path dataDir, ApplicationContext appContext,
                         PluginEventBus eventBus, Map<String, Object> config) {
        this.pluginId = pluginId;
        this.dataDir = dataDir;
        this.appContext = appContext;
        this.eventBus = eventBus;
        this.config = config;
    }

    public String getPluginId() { return pluginId; }
    public Path getDataDir() { return dataDir; }
    public ApplicationContext getAppContext() { return appContext; }
    public PluginEventBus getEventBus() { return eventBus; }
    public Map<String, Object> getConfig() { return config; }

    public void setConfig(Map<String, Object> config) {
        this.config = config;
    }

    public <T> T getService(Class<T> serviceClass) {
        return appContext.getBean(serviceClass);
    }
}
