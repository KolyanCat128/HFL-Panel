package net.hfl.panel.plugin;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Consumer;

public class PluginEventBus {

    private final Map<String, List<Consumer<Object>>> listeners = new ConcurrentHashMap<>();

    public void on(String event, Consumer<Object> handler) {
        listeners.computeIfAbsent(event, k -> new CopyOnWriteArrayList<>()).add(handler);
    }

    public void off(String event, Consumer<Object> handler) {
        List<Consumer<Object>> handlers = listeners.get(event);
        if (handlers != null) {
            handlers.remove(handler);
        }
    }

    public void emit(String event, Object payload) {
        List<Consumer<Object>> handlers = listeners.get(event);
        if (handlers != null) {
            for (Consumer<Object> handler : handlers) {
                try {
                    handler.accept(payload);
                } catch (Exception e) {
                    // Log but don't propagate plugin errors
                }
            }
        }
    }

    public void removeAll(String eventPrefix) {
        listeners.keySet().removeIf(k -> k.startsWith(eventPrefix));
    }
}
