package com.ssafy.oq.common.controller;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

@RestController
@RequestMapping("/api/proxy")
@Slf4j
public class ProxyController {

    private final RestTemplate restTemplate = new RestTemplate();

    @GetMapping("/image")
    public ResponseEntity<byte[]> proxyImage(@RequestParam("url") String imageUrl) {
        try {
            log.info("이미지 프록시 요청: {}", imageUrl);

            // S3 이미지 다운로드
            ResponseEntity<byte[]> response = restTemplate.getForEntity(imageUrl, byte[].class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                // Content-Type 설정
                HttpHeaders headers = new HttpHeaders();

                // 원본 응답에서 Content-Type 가져오기
                String contentType = response.getHeaders().getContentType() != null ?
                    response.getHeaders().getContentType().toString() : "image/jpeg";
                headers.set("Content-Type", contentType);

                // CORS 헤더 추가
                headers.set("Access-Control-Allow-Origin", "*");
                headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
                headers.set("Access-Control-Allow-Headers", "*");

                log.info("이미지 프록시 성공: {} bytes", response.getBody().length);
                return new ResponseEntity<>(response.getBody(), headers, HttpStatus.OK);
            } else {
                log.error("이미지 다운로드 실패: {}", response.getStatusCode());
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            log.error("이미지 프록시 오류: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
}