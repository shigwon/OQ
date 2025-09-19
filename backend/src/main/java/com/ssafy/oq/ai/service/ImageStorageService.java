package com.ssafy.oq.ai.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.time.Duration;
import java.util.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class ImageStorageService {

    private final S3Client s3Client;
    private final RedisTemplate<String, Object> redisTemplate;

    private static final String S3_BUCKET_NAME = "your-clothing-images-bucket";
    private static final String REDIS_PREFIX = "clothing_images:";
    private static final Duration REDIS_TTL = Duration.ofHours(24); // 24시간 후 휘발

    public Map<String, Object> processAndStoreImages(List<byte[]> images, Map<String, Object> recommendationData) {
        List<String> s3Paths = new ArrayList<>();
        String sessionId = generateSessionId();

        try {
            // 이미지들을 S3에 업로드
            for (int i = 0; i < images.size(); i++) {
                byte[] imageData = images.get(i);
                String fileName = String.format("clothing/%s/image_%d.jpg", sessionId, i);

                // S3에 업로드
                String s3Path = uploadToS3(imageData, fileName);
                s3Paths.add(s3Path);

                log.info("이미지 S3 업로드 완료: {}", s3Path);
            }

            // Redis에 이미지 경로와 추천 정보 저장
            Map<String, Object> redisData = new HashMap<>();
            redisData.put("image_paths", s3Paths);
            redisData.put("recommendation_data", recommendationData);
            redisData.put("created_at", System.currentTimeMillis());
            redisData.put("session_id", sessionId);

            String redisKey = REDIS_PREFIX + sessionId;
            redisTemplate.opsForValue().set(redisKey, redisData, REDIS_TTL);

            log.info("Redis에 데이터 저장 완료: {} (TTL: {})", redisKey, REDIS_TTL);

            // 응답 데이터 구성
            Map<String, Object> result = new HashMap<>();
            result.put("session_id", sessionId);
            result.put("image_paths", s3Paths);
            result.put("images_count", images.size());

            return result;

        } catch (Exception e) {
            log.error("이미지 저장 처리 실패", e);
            // S3 업로드된 파일들 정리 (롤백)
            cleanupS3Files(s3Paths);
            throw new RuntimeException("이미지 저장 실패: " + e.getMessage(), e);
        }
    }

    private String uploadToS3(byte[] imageData, String fileName) {
        try {
            PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                    .bucket(S3_BUCKET_NAME)
                    .key(fileName)
                    .contentType("image/jpeg")
                    .build();

            s3Client.putObject(putObjectRequest, RequestBody.fromBytes(imageData));

            // S3 URL 반환
            return String.format("https://%s.s3.amazonaws.com/%s", S3_BUCKET_NAME, fileName);

        } catch (Exception e) {
            log.error("S3 업로드 실패: {}", fileName, e);
            throw new RuntimeException("S3 업로드 실패: " + e.getMessage(), e);
        }
    }

    private String generateSessionId() {
        return "session_" + System.currentTimeMillis() + "_" + UUID.randomUUID().toString().substring(0, 8);
    }

    private void cleanupS3Files(List<String> s3Paths) {
        for (String s3Path : s3Paths) {
            try {
                String fileName = s3Path.substring(s3Path.lastIndexOf("/") + 1);
                s3Client.deleteObject(builder -> builder.bucket(S3_BUCKET_NAME).key(fileName));
                log.info("S3 파일 정리 완료: {}", s3Path);
            } catch (Exception e) {
                log.error("S3 파일 정리 실패: {}", s3Path, e);
            }
        }
    }

    // Redis에서 데이터 조회
    public Map<String, Object> getImageData(String sessionId) {
        String redisKey = REDIS_PREFIX + sessionId;
        return (Map<String, Object>) redisTemplate.opsForValue().get(redisKey);
    }

    // Redis에서 데이터 삭제 (사용자가 선택했을 때)
    public void deleteImageData(String sessionId) {
        String redisKey = REDIS_PREFIX + sessionId;
        redisTemplate.delete(redisKey);
        log.info("Redis에서 데이터 삭제: {}", redisKey);
    }
}