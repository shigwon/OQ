package com.ssafy.oq.ai.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Service
@Slf4j
public class AiService {

    @Value("${ai.server.url:http://localhost:8000}")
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
}