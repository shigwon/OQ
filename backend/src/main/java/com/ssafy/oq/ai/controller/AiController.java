package com.ssafy.oq.ai.controller;

import com.ssafy.oq.ai.service.AiService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@Slf4j
public class AiController {

    private final AiService aiService;

    @PostMapping("/request")
    public ResponseEntity<Map<String, Object>> forwardToAiServer(@RequestBody Map<String, Object> requestBody) {
        log.info("AI 요청 받음: {}", requestBody);

        try {
            Map<String, Object> response = aiService.forwardRequest(requestBody);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("AI 서버 요청 실패", e);
            return ResponseEntity.internalServerError()
                    .body(Map.of(
                            "success", false,
                            "error", "AI 서버 연결 실패",
                            "detail", e.getMessage()
                    ));
        }
    }
}