package net.hfl.panel.plugin;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationContext;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.IOException;
import java.net.URL;
import java.net.URLClassLoader;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.jar.JarFile;
import java.util.stream.Stream;

@Service
public class PluginManager {

    private static final Logger log = LoggerFactory.getLogger(PluginManager.class);

    private final ApplicationContext appContext;
    private final PluginEventBus eventBus = new PluginEventBus();
    private final Map<String, LoadedPlugin> plugins = new ConcurrentHashMap<>();

    @Value("${hfl.plugins.directory:./plugins}")
    private String pluginsDirectory;

    @Value("${hfl.plugins.auto-load:true}")
    private boolean autoLoad;

    public PluginManager(ApplicationContext appContext) {
        this.appContext = appContext;
    }

    @PostConstruct
    public void init() {
        Path pluginDir = Path.of(pluginsDirectory);
        try {
            Files.createDirectories(pluginDir);
        } catch (IOException e) {
            log.error("Failed to create plugins directory", e);
            return;
        }

        if (autoLoad) {
            scanAndLoad();
        }
        log.info("Plugin manager initialized, {} plugins loaded", plugins.size());
    }

    @PreDestroy
    public void shutdown() {
        plugins.values().forEach(lp -> {
            try {
                lp.plugin().onDisable();
                log.info("Disabled plugin: {}", lp.meta().id());
            } catch (Exception e) {
                log.error("Error disabling plugin {}", lp.meta().id(), e);
            }
        });
        plugins.clear();
    }

    public void scanAndLoad() {
        Path pluginDir = Path.of(pluginsDirectory);
        try (Stream<Path> paths = Files.list(pluginDir)) {
            paths.filter(p -> p.toString().endsWith(".jar"))
                    .forEach(this::loadJarPlugin);
        } catch (IOException e) {
            log.error("Error scanning plugins directory", e);
        }
    }

    public void loadJarPlugin(Path jarPath) {
        try {
            URLClassLoader classLoader = new URLClassLoader(
                    new URL[]{jarPath.toUri().toURL()},
                    getClass().getClassLoader()
            );

            // Look for plugin descriptor in META-INF/hfl-plugin.properties
            var props = new Properties();
            var descriptor = classLoader.getResourceAsStream("META-INF/hfl-plugin.properties");
            if (descriptor == null) {
                // Try ServiceLoader
                loadViaSPI(classLoader);
                return;
            }

            props.load(descriptor);
            String mainClass = props.getProperty("main-class");
            if (mainClass == null) {
                log.warn("No main-class in plugin descriptor: {}", jarPath);
                return;
            }

            Class<?> clazz = classLoader.loadClass(mainClass);
            if (!HflPlugin.class.isAssignableFrom(clazz)) {
                log.warn("Plugin main class does not implement HflPlugin: {}", mainClass);
                return;
            }

            HflPlugin plugin = (HflPlugin) clazz.getDeclaredConstructor().newInstance();
            enablePlugin(plugin);

        } catch (Exception e) {
            log.error("Failed to load plugin from {}", jarPath, e);
        }
    }

    private void loadViaSPI(ClassLoader classLoader) {
        ServiceLoader<HflPlugin> loader = ServiceLoader.load(HflPlugin.class, classLoader);
        for (HflPlugin plugin : loader) {
            enablePlugin(plugin);
        }
    }

    private void enablePlugin(HflPlugin plugin) {
        PluginMeta meta = plugin.getMeta();
        if (plugins.containsKey(meta.id())) {
            log.warn("Plugin {} is already loaded, skipping", meta.id());
            return;
        }

        // Check dependencies
        if (meta.dependencies() != null) {
            for (String dep : meta.dependencies()) {
                if (!plugins.containsKey(dep)) {
                    log.error("Plugin {} requires dependency {} which is not loaded", meta.id(), dep);
                    return;
                }
            }
        }

        Path dataDir = Path.of(pluginsDirectory, meta.id());
        try {
            Files.createDirectories(dataDir);
        } catch (IOException e) {
            log.error("Failed to create plugin data directory", e);
        }

        Map<String, Object> config = loadPluginConfig(meta.id());
        PluginContext context = new PluginContext(meta.id(), dataDir, appContext, eventBus, config);

        try {
            plugin.onEnable(context);
            plugins.put(meta.id(), new LoadedPlugin(meta, plugin, context));
            log.info("Enabled plugin: {} v{} by {}", meta.name(), meta.version(), meta.author());
        } catch (Exception e) {
            log.error("Failed to enable plugin {}", meta.id(), e);
        }
    }

    public boolean disablePlugin(String pluginId) {
        LoadedPlugin lp = plugins.remove(pluginId);
        if (lp == null) return false;

        try {
            lp.plugin().onDisable();
            eventBus.removeAll(pluginId + ".");
            log.info("Disabled plugin: {}", pluginId);
            return true;
        } catch (Exception e) {
            log.error("Error disabling plugin {}", pluginId, e);
            return false;
        }
    }

    public boolean reloadPlugin(String pluginId) {
        LoadedPlugin lp = plugins.get(pluginId);
        if (lp == null) return false;

        disablePlugin(pluginId);

        // Re-scan for the jar
        Path pluginDir = Path.of(pluginsDirectory);
        try (Stream<Path> paths = Files.list(pluginDir)) {
            paths.filter(p -> p.toString().endsWith(".jar"))
                    .forEach(this::loadJarPlugin);
        } catch (IOException e) {
            log.error("Error reloading plugin {}", pluginId, e);
        }

        return plugins.containsKey(pluginId);
    }

    public Collection<LoadedPlugin> getLoadedPlugins() {
        return Collections.unmodifiableCollection(plugins.values());
    }

    public Optional<LoadedPlugin> getPlugin(String pluginId) {
        return Optional.ofNullable(plugins.get(pluginId));
    }

    public PluginEventBus getEventBus() {
        return eventBus;
    }

    public void updatePluginConfig(String pluginId, Map<String, Object> newConfig) {
        LoadedPlugin lp = plugins.get(pluginId);
        if (lp != null) {
            lp.context().setConfig(newConfig);
            lp.plugin().onConfigChange(newConfig);
            savePluginConfig(pluginId, newConfig);
        }
    }

    private Map<String, Object> loadPluginConfig(String pluginId) {
        Path configPath = Path.of(pluginsDirectory, pluginId, "config.properties");
        if (!Files.exists(configPath)) {
            return new HashMap<>();
        }
        try {
            Properties props = new Properties();
            props.load(Files.newInputStream(configPath));
            Map<String, Object> config = new HashMap<>();
            props.forEach((k, v) -> config.put(k.toString(), v));
            return config;
        } catch (IOException e) {
            return new HashMap<>();
        }
    }

    private void savePluginConfig(String pluginId, Map<String, Object> config) {
        Path configPath = Path.of(pluginsDirectory, pluginId, "config.properties");
        Properties props = new Properties();
        config.forEach((k, v) -> props.setProperty(k, v.toString()));
        try {
            props.store(Files.newOutputStream(configPath), "HFL Plugin Config");
        } catch (IOException e) {
            log.error("Failed to save config for plugin {}", pluginId, e);
        }
    }

    public record LoadedPlugin(PluginMeta meta, HflPlugin plugin, PluginContext context) {}
}
