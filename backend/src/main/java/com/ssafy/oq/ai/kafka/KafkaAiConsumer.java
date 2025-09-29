package com.ssafy.oq.ai.kafka;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CompletableFuture;

@Component
@Slf4j
public class KafkaAiConsumer {

    private final Map<String, CompletableFuture<Map<String, Object>>> pendingResponses = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @KafkaListener(topics = "${kafka.topic.ai-response:ai-response}", groupId = "${kafka.consumer.group-id:backend-consumer-group}")
    public void consumeAiResponse(Map<String, Object> response) {
        String correlationId = (String) response.get("correlationId");

        log.info("Received AI response from Kafka - CorrelationId: {}", correlationId);

        CompletableFuture<Map<String, Object>> future = pendingResponses.remove(correlationId);

        if (future != null) {
            future.complete(response);
            log.info("AI response delivered to waiting request - CorrelationId: {}", correlationId);
        } else {
            log.warn("No waiting request found for CorrelationId: {}", correlationId);
        }
    }

    public CompletableFuture<Map<String, Object>> registerPendingResponse(String correlationId) {
        CompletableFuture<Map<String, Object>> future = new CompletableFuture<>();
        pendingResponses.put(correlationId, future);
        log.info("Registered pending response - CorrelationId: {}", correlationId);
        return future;
    }

    public void removePendingResponse(String correlationId) {
        CompletableFuture<Map<String, Object>> future = pendingResponses.remove(correlationId);
        if (future != null && !future.isDone()) {
            future.completeExceptionally(new RuntimeException("Request timeout"));
        }
    }
}