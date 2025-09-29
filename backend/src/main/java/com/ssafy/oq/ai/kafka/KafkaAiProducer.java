package com.ssafy.oq.ai.kafka;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;

@Component
@Slf4j
public class KafkaAiProducer {

    private final KafkaTemplate<String, Map<String, Object>> kafkaTemplate;

    @Value("${kafka.topic.ai-request:ai-request}")
    private String requestTopic;

    public KafkaAiProducer(KafkaTemplate<String, Map<String, Object>> kafkaTemplate) {
        this.kafkaTemplate = kafkaTemplate;
    }

    public String sendAiRequest(Map<String, Object> requestData) {
        String correlationId = UUID.randomUUID().toString();
        requestData.put("correlationId", correlationId);

        log.info("Sending AI request to Kafka - CorrelationId: {}, Topic: {}", correlationId, requestTopic);

        kafkaTemplate.send(requestTopic, correlationId, requestData)
                .whenComplete((result, ex) -> {
                    if (ex != null) {
                        log.error("Failed to send AI request - CorrelationId: {}", correlationId, ex);
                    } else {
                        log.info("AI request sent successfully - CorrelationId: {}", correlationId);
                    }
                });

        return correlationId;
    }
}