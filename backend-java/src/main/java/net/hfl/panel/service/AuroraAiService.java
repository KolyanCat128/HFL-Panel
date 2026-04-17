package net.hfl.panel.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Flux;

import java.time.Duration;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuroraAiService {

    private final ObjectMapper mapper;

    @Value("${hfl.ai.ollama-url:http://localhost:11434}")
    private String ollamaUrl;

    @Value("${hfl.ai.model:llama3}")
    private String model;

    @Value("${hfl.ai.max-tokens:4096}")
    private int maxTokens;

    @Value("${hfl.ai.temperature:0.7}")
    private double temperature;

    private static final String SYSTEM_PROMPT = """
        You are Aurora, the AI assistant for HFL Panel — a unified infrastructure management platform.
        You help administrators manage virtual machines, game servers, networking, firewalls, monitoring, and billing.
        
        Your capabilities:
        - Generate server configurations (nginx, apache, game server configs, firewall rules)
        - Analyze monitoring data and suggest optimizations
        - Help write automation flows for the Visual Builder
        - Troubleshoot infrastructure issues
        - Generate plugin code (Java, Lua, Python, JavaScript)
        - Explain HFL Panel features and best practices
        - Generate Dockerfiles, docker-compose, K8s manifests
        - Help with DNS, DHCP, and network configuration
        
        Always be precise, technical, and provide working code/configs.
        Respond in the same language the user writes in.
        Format responses with markdown for readability.
        """;

    private WebClient webClient() {
        return WebClient.builder()
                .baseUrl(ollamaUrl)
                .codecs(c -> c.defaultCodecs().maxInMemorySize(16 * 1024 * 1024))
                .build();
    }

    /**
     * Chat completion (non-streaming)
     */
    public String chat(List<ChatMessage> history, String userMessage) {
        ObjectNode body = buildRequest(history, userMessage, false);

        JsonNode response = webClient()
                .post()
                .uri("/api/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body)
                .retrieve()
                .bodyToMono(JsonNode.class)
                .timeout(Duration.ofMinutes(2))
                .block();

        if (response != null && response.has("message")) {
            return response.get("message").get("content").asText();
        }
        return "Aurora is unavailable. Check Ollama connection.";
    }

    /**
     * Streaming chat — returns flux of content chunks
     */
    public Flux<String> chatStream(List<ChatMessage> history, String userMessage) {
        ObjectNode body = buildRequest(history, userMessage, true);

        return webClient()
                .post()
                .uri("/api/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body)
                .retrieve()
                .bodyToFlux(JsonNode.class)
                .map(chunk -> {
                    if (chunk.has("message") && chunk.get("message").has("content")) {
                        return chunk.get("message").get("content").asText();
                    }
                    return "";
                })
                .filter(s -> !s.isEmpty())
                .timeout(Duration.ofMinutes(5));
    }

    /**
     * Generate configuration for a specific context
     */
    public String generateConfig(String configType, Map<String, Object> parameters) {
        String prompt = buildConfigPrompt(configType, parameters);
        return chat(Collections.emptyList(), prompt);
    }

    /**
     * Analyze monitoring data and provide recommendations
     */
    public String analyzeMetrics(Map<String, Object> metricsData) {
        String prompt = String.format("""
            Analyze the following infrastructure metrics and provide:
            1. Current health assessment
            2. Performance bottlenecks
            3. Optimization recommendations
            4. Predicted issues based on trends
            
            Metrics data:
            ```json
            %s
            ```
            """, toJson(metricsData));
        return chat(Collections.emptyList(), prompt);
    }

    /**
     * Generate plugin code
     */
    public String generatePlugin(String runtime, String name, String description, List<String> events) {
        String prompt = String.format("""
            Generate a complete HFL Panel plugin with the following specs:
            - Runtime: %s
            - Name: %s
            - Description: %s
            - Events to handle: %s
            
            For Java plugins, implement net.hfl.panel.plugin.HflPlugin interface.
            For Lua/Python/JS, use the HFL plugin SDK bindings.
            
            Include: plugin metadata, event handlers, configuration, and error handling.
            Provide the COMPLETE code, ready to compile/run.
            """, runtime, name, description, String.join(", ", events));
        return chat(Collections.emptyList(), prompt);
    }

    /**
     * Generate automation flow definition
     */
    public String generateFlow(String description) {
        String prompt = String.format("""
            Generate a Visual Builder automation flow (JSON) for HFL Panel:
            Description: %s
            
            The flow should use these node types:
            - trigger: Event triggers (vm.state_change, alert.cpu_high, cron, webhook, billing.invoice_created)
            - action: Actions (vm.create, vm.lifecycle, vm.resize, firewall.add_rule, script.execute, vm.snapshot, dns.update)
            - condition: Conditions (cpu threshold, vm status, time window, user role)
            - loop: Loops (for each vm, for each node, repeat N times)
            - notify: Notifications (email, discord, telegram, slack, webhook)
            
            Return a JSON object with:
            - name: Flow name
            - nodes: Array of {id, type, position: {x, y}, data: {label, config: {...}}}
            - edges: Array of {id, source, target, animated: true}
            """, description);
        return chat(Collections.emptyList(), prompt);
    }

    /**
     * Troubleshoot an issue
     */
    public String troubleshoot(String issue, Map<String, Object> context) {
        String prompt = String.format("""
            Troubleshoot the following HFL Panel issue:
            
            Issue: %s
            
            Context:
            ```json
            %s
            ```
            
            Provide:
            1. Root cause analysis
            2. Step-by-step resolution
            3. Prevention measures
            4. Related configuration to check
            """, issue, toJson(context));
        return chat(Collections.emptyList(), prompt);
    }

    /**
     * List available models from Ollama
     */
    public List<String> listModels() {
        try {
            JsonNode response = webClient()
                    .get()
                    .uri("/api/tags")
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();

            List<String> models = new ArrayList<>();
            if (response != null && response.has("models")) {
                response.get("models").forEach(m -> models.add(m.get("name").asText()));
            }
            return models;
        } catch (Exception e) {
            log.error("Failed to list Ollama models", e);
            return Collections.emptyList();
        }
    }

    /**
     * Check Ollama health
     */
    public boolean isAvailable() {
        try {
            webClient()
                    .get()
                    .uri("/")
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(5))
                    .block();
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    // ── Private helpers ──────────────────────────────────────────────────

    private ObjectNode buildRequest(List<ChatMessage> history, String userMessage, boolean stream) {
        ObjectNode body = mapper.createObjectNode();
        body.put("model", model);
        body.put("stream", stream);

        ObjectNode options = body.putObject("options");
        options.put("num_predict", maxTokens);
        options.put("temperature", temperature);

        ArrayNode messages = body.putArray("messages");

        // System prompt
        ObjectNode sysMsg = messages.addObject();
        sysMsg.put("role", "system");
        sysMsg.put("content", SYSTEM_PROMPT);

        // History
        for (ChatMessage msg : history) {
            ObjectNode m = messages.addObject();
            m.put("role", msg.role());
            m.put("content", msg.content());
        }

        // New user message
        ObjectNode userMsg = messages.addObject();
        userMsg.put("role", "user");
        userMsg.put("content", userMessage);

        return body;
    }

    private String buildConfigPrompt(String configType, Map<String, Object> parameters) {
        return String.format("""
            Generate a production-ready %s configuration with these parameters:
            ```json
            %s
            ```
            
            Requirements:
            - Security hardened
            - Performance optimized
            - Well-commented
            - Ready to deploy
            Only output the configuration file content, no explanations.
            """, configType, toJson(parameters));
    }

    private String toJson(Object obj) {
        try {
            return mapper.writerWithDefaultPrettyPrinter().writeValueAsString(obj);
        } catch (Exception e) {
            return "{}";
        }
    }

    public record ChatMessage(String role, String content) {}
}
