package com.ssafy.oq.ai.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;
import java.util.HashMap;
import java.util.List;

@Service
@Slf4j
public class HadoopService {

    @Value("${hadoop.server.url:http://localhost:9000}")
    private String hadoopServerUrl;

    private final RestTemplate restTemplate;
    private final ImageStorageService imageStorageService;

    public HadoopService(ImageStorageService imageStorageService) {
        this.restTemplate = new RestTemplate();
        this.imageStorageService = imageStorageService;
    }

    public Map<String, Object> generateClothingImages(Map<String, Object> aiRecommendationData) {
        String hadoopEndpoint = hadoopServerUrl + "/generate-images";

        log.info("Hadoop 서버로 이미지 생성 요청: {} -> {}", aiRecommendationData, hadoopEndpoint);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        // AI 추천 데이터를 Hadoop에 전달
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(aiRecommendationData, headers);

        try {
            ResponseEntity<Map> response = restTemplate.exchange(
                    hadoopEndpoint,
                    HttpMethod.POST,
                    entity,
                    Map.class
            );

            Map<String, Object> hadoopResponse = response.getBody();
            log.info("Hadoop 서버 응답: {}", hadoopResponse);

            if (hadoopResponse != null && hadoopResponse.containsKey("images")) {
                // 이미지를 S3에 업로드하고 Redis에 저장
                List<byte[]> images = (List<byte[]>) hadoopResponse.get("images");
                return imageStorageService.processAndStoreImages(images, aiRecommendationData);
            }

            return hadoopResponse;

        } catch (Exception e) {
            log.error("Hadoop 서버 통신 오류", e);
            throw new RuntimeException("Hadoop 서버 통신 실패: " + e.getMessage(), e);
        }
    }
}