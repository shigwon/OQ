package com.ssafy.oq.ai.controller;

import com.ssafy.oq.ai.dto.AIRecommendationRequest;
import com.ssafy.oq.ai.dto.AIRecommendationResponse;
import com.ssafy.oq.chat.dto.SaveRecommendationRequestDto;
import com.ssafy.oq.chat.service.ChatMessageService;
import com.ssafy.oq.chat.service.DummyRecommendationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AIRecommendationController {

    private final ChatMessageService chatMessageService;
    private final DummyRecommendationService dummyRecommendationService;

    @PostMapping("/recommend")
    public ResponseEntity<AIRecommendationResponse> recommendClothing(
            @RequestBody AIRecommendationRequest request) {

        try {
            Integer messageId = request.getMessageId();

            if (messageId != null && request.isFinalRecommendation()) {
                SaveRecommendationRequestDto recommendationData =
                    dummyRecommendationService.createDummyRecommendation(messageId);

                chatMessageService.saveRecommendations(recommendationData);
            }

            AIRecommendationResponse response = AIRecommendationResponse.builder()
                    .success(true)
                    .message("추천이 완료되었습니다.")
                    .build();

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            AIRecommendationResponse errorResponse = AIRecommendationResponse.builder()
                    .success(false)
                    .message("추천 중 오류가 발생했습니다: " + e.getMessage())
                    .build();
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }
}