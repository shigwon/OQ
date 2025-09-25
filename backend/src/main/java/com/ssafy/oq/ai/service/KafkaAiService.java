package com.ssafy.oq.ai.service;

import com.ssafy.oq.ai.kafka.KafkaAiConsumer;
import com.ssafy.oq.ai.kafka.KafkaAiProducer;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

@Service
@Slf4j
public class KafkaAiService {

    private final KafkaAiProducer kafkaAiProducer;
    private final KafkaAiConsumer kafkaAiConsumer;

    @Value("${kafka.ai.response.timeout:120000}")
    private long responseTimeout;

    public KafkaAiService(KafkaAiProducer kafkaAiProducer, KafkaAiConsumer kafkaAiConsumer) {
        this.kafkaAiProducer = kafkaAiProducer;
        this.kafkaAiConsumer = kafkaAiConsumer;
    }

    public Map<String, Object> forwardRequestViaKafka(Map<String, Object> requestBody) {
        log.info("Forwarding AI request via Kafka: {}", requestBody);
        long startTime = System.currentTimeMillis();

        String correlationId = kafkaAiProducer.sendAiRequest(requestBody);

        CompletableFuture<Map<String, Object>> responseFuture =
            kafkaAiConsumer.registerPendingResponse(correlationId);

        try {
            Map<String, Object> response = responseFuture.get(responseTimeout, TimeUnit.MILLISECONDS);
            long processingTime = System.currentTimeMillis() - startTime;
            log.info("Received AI response for CorrelationId: {} (Processing time: {}ms)", correlationId, processingTime);
            return response;

        } catch (Exception e) {
            long processingTime = System.currentTimeMillis() - startTime;
            log.error("Timeout or error waiting for AI response - CorrelationId: {}, Processing time: {}ms, Timeout setting: {}ms",
                correlationId, processingTime, responseTimeout, e);
            kafkaAiConsumer.removePendingResponse(correlationId);
            throw new RuntimeException("AI 서버 응답 대기 중 오류 발생: " + e.getMessage(), e);
        }
    }
}