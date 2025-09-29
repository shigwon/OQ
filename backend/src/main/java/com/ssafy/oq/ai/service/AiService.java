package com.ssafy.oq.ai.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.oq.chat.entity.ChatMessage;
import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.chat.entity.SenderType;
import com.ssafy.oq.chat.service.ChatMessageService;

@Service
@Slf4j
public class AiService {

    @Value("${AI_SERVER_URL:http://localhost:8000}")
    private String aiServerUrl;

    @Value("${hadoop.server.url:http://localhost:9000}")
    private String hadoopServerUrl;

    private final RestTemplate restTemplate;
    private final HadoopService hadoopService;

    public AiService(HadoopService hadoopService) {
        this.restTemplate = new RestTemplate();
        this.hadoopService = hadoopService;
    }

    public Map<String, Object>  forwardRequest(Map<String, Object> requestBody) {
        String aiEndpoint = aiServerUrl + "/ai/request";

        log.info("AI 서버로 요청 전달: {} -> {}", requestBody, aiEndpoint);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

        try {
            ResponseEntity<Map> response = restTemplate.exchange(
                    aiEndpoint,
                    HttpMethod.POST,
                    entity,
                    Map.class
            );

            Map<String, Object> responseBody = response.getBody();

            // flag 정보 확인 및 처리
            if (responseBody != null && responseBody.containsKey("data")) {
                Map<String, Object> data = (Map<String, Object>) responseBody.get("data");
                if (data != null && data.containsKey("flag")) {
                    Integer flag = (Integer) data.get("flag");
                    log.info("AI 응답 flag: {} ({})", flag, flag == 1 ? "최종 추천" : "추가 질문");

                    // flag가 1이면 Hadoop 서버에 이미지 생성 요청
                    if (flag == 1) {
                        log.info("최종 추천 완료, Hadoop 서버로 이미지 생성 요청");
                        try {
                            Map<String, Object> hadoopResponse = hadoopService.generateClothingImages(data);
                            // Hadoop 응답을 AI 응답에 추가
                            data.put("images", hadoopResponse.get("images"));
                            data.put("image_paths", hadoopResponse.get("image_paths"));
                        } catch (Exception e) {
                            log.error("Hadoop 서버 이미지 생성 실패", e);
                            // 이미지 생성 실패해도 AI 응답은 그대로 반환
                        }
                    }
                }
            }

            log.info("AI 서버 응답: {}", responseBody);
            return responseBody;

        } catch (Exception e) {
            log.error("AI 서버 통신 오류", e);
            throw new RuntimeException("AI 서버 통신 실패: " + e.getMessage(), e);
        }
    }

    public void forwardDebugStreamRequest(Map<String, Object> requestBody, SseEmitter emitter) {
        String debugEndpoint = aiServerUrl + "/ai/request/debug-stream";

        log.info("AI 서버 디버그 스트리밍 시작: {}", debugEndpoint);

        try {
            // HTTP 연결 설정
            URL url = new URL(debugEndpoint);
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setRequestMethod("POST");
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setRequestProperty("Accept", "text/event-stream");
            connection.setDoOutput(true);

            // 요청 본문 전송
            ObjectMapper objectMapper = new ObjectMapper();
            String jsonRequestBody = objectMapper.writeValueAsString(requestBody);

            try (var outputStream = connection.getOutputStream()) {
                outputStream.write(jsonRequestBody.getBytes());
                outputStream.flush();
            }

            // 스트리밍 응답 읽기
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(connection.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    if (line.startsWith("data: ")) {
                        String data = line.substring(6); // "data: " 제거

                        try {
                            // 디버그 메시지를 클라이언트로 전송
                            emitter.send(SseEmitter.event()
                                    .name("debug")
                                    .data(data));

                            log.debug("디버그 메시지 전송: {}", data);
                        } catch (Exception sendError) {
                            log.warn("디버그 메시지 전송 실패: {}", sendError.getMessage());
                            break;
                        }
                    }
                }
            }

            log.info("AI 서버 디버그 스트리밍 완료");

        } catch (Exception e) {
            log.error("AI 서버 디버그 스트리밍 실패", e);
            try {
                emitter.send(SseEmitter.event()
                        .name("debug")
                        .data("{\"content\": \"디버그 스트리밍 연결 실패\"}"));
            } catch (Exception sendError) {
                log.error("디버그 에러 메시지 전송 실패", sendError);
            }
        }
    }

    public Map<String, Object> forwardRequestSync(Map<String, Object> requestBody) {
        String aiEndpoint = aiServerUrl + "/ai/request";

        log.info("AI 서버 동기 스트리밍 요청: {}", aiEndpoint);

        try {
            // HTTP 연결 설정
            URL url = new URL(aiEndpoint);
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setRequestMethod("POST");
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setRequestProperty("Accept", "text/event-stream");
            connection.setDoOutput(true);

            // 요청 본문 전송
            ObjectMapper objectMapper = new ObjectMapper();
            String jsonRequestBody = objectMapper.writeValueAsString(requestBody);

            try (var outputStream = connection.getOutputStream()) {
                outputStream.write(jsonRequestBody.getBytes());
                outputStream.flush();
            }

            // 스트리밍 응답을 읽어서 최종 complete 이벤트의 데이터만 반환
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(connection.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    if (line.startsWith("data: ")) {
                        String data = line.substring(6); // "data: " 제거

                        try {
                            ObjectMapper mapper = new ObjectMapper();
                            var jsonData = mapper.readTree(data);
                            String eventType = jsonData.has("type") ? jsonData.get("type").asText() : "message";

                            // complete 이벤트에서 최종 데이터 반환
                            if ("complete".equals(eventType)) {
                                if (jsonData.has("data")) {
                                    return mapper.convertValue(jsonData.get("data"), Map.class);
                                }
                            }
                        } catch (Exception e) {
                            log.warn("스트리밍 데이터 파싱 실패: {}", e.getMessage());
                        }
                    }
                }
            }

            throw new RuntimeException("AI 서버에서 완료 이벤트를 받지 못했습니다.");

        } catch (Exception e) {
            log.error("AI 서버 동기 스트리밍 실패", e);
            throw new RuntimeException("AI 서버 통신 실패: " + e.getMessage(), e);
        }
    }

    public void forwardStreamingRequest(Map<String, Object> requestBody, SseEmitter emitter,
                                       ChatSession chatSession, ChatMessageService chatMessageService) {
        String aiEndpoint = aiServerUrl + "/ai/request";

        log.info("AI 서버 스트리밍 프록시 시작: {}", aiEndpoint);

        try {
            // HTTP 연결 설정
            URL url = new URL(aiEndpoint);
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setRequestMethod("POST");
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setRequestProperty("Accept", "text/event-stream");
            connection.setDoOutput(true);

            // 요청 본문 전송
            ObjectMapper objectMapper = new ObjectMapper();
            String jsonRequestBody = objectMapper.writeValueAsString(requestBody);

            try (var outputStream = connection.getOutputStream()) {
                outputStream.write(jsonRequestBody.getBytes());
                outputStream.flush();
            }

            // 스트리밍 응답을 그대로 프론트엔드로 전달
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(connection.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    if (line.startsWith("data: ")) {
                        String data = line.substring(6); // "data: " 제거

                        try {
                            // AI 서버의 스트리밍 데이터를 그대로 전달
                            ObjectMapper mapper = new ObjectMapper();
                            var jsonData = mapper.readTree(data);
                            String eventType = jsonData.has("type") ? jsonData.get("type").asText() : "message";

                            // 이벤트 타입에 따라 처리
                            if ("debug".equals(eventType)) {
                                // 디버그 메시지는 그대로 전달
                                emitter.send(SseEmitter.event()
                                        .name("debug")
                                        .data(data));
                            } else if ("complete".equals(eventType)) {
                                // 완료 이벤트에서 AI 메시지 DB 저장
                                if (jsonData.has("data")) {
                                    var responseData = jsonData.get("data");
                                    if (responseData.has("full_response")) {
                                        String aiResponse = responseData.get("full_response").asText();

                                        ChatMessage aiMessage = ChatMessage.builder()
                                                .chatSession(chatSession)
                                                .messageContent(aiResponse)
                                                .senderType(SenderType.AI)
                                                .build();
                                        chatMessageService.createChatMessage(aiMessage);
                                    }
                                }

                                // 완료 이벤트 전달
                                emitter.send(SseEmitter.event()
                                        .name("complete")
                                        .data(data));

                                // 스트리밍 종료
                                emitter.complete();
                                return;
                            } else {
                                // 기타 이벤트는 그대로 전달
                                emitter.send(SseEmitter.event()
                                        .name(eventType)
                                        .data(data));
                            }

                            log.debug("스트리밍 데이터 전달: {} - {}", eventType, data);
                        } catch (Exception sendError) {
                            log.warn("스트리밍 데이터 전송 실패: {}", sendError.getMessage());
                            break;
                        }
                    }
                }
            }

            log.info("AI 서버 스트리밍 프록시 완료");

        } catch (Exception e) {
            log.error("AI 서버 스트리밍 프록시 실패", e);
            try {
                emitter.send(SseEmitter.event()
                        .name("error")
                        .data("{\"error\": \"AI 서버 연결 실패\", \"detail\": \"" + e.getMessage() + "\"}"));
                emitter.complete();
            } catch (Exception sendError) {
                log.error("에러 메시지 전송 실패", sendError);
                emitter.completeWithError(sendError);
            }
        }
    }
}