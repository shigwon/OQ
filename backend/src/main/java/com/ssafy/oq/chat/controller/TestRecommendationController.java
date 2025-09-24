package com.ssafy.oq.chat.controller;

import com.ssafy.oq.chat.dto.SaveRecommendationRequestDto;
import com.ssafy.oq.chat.service.ChatMessageService;
import com.ssafy.oq.chat.service.DummyRecommendationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/test")
@RequiredArgsConstructor
public class TestRecommendationController {

    private final ChatMessageService chatMessageService;
    private final DummyRecommendationService dummyRecommendationService;

    @PostMapping("/recommendations/{message-id}")
    public ResponseEntity<String> createDummyRecommendation(
            @PathVariable(name = "message-id") int messageId) {
        try {
            SaveRecommendationRequestDto dummyData =
                    dummyRecommendationService.createDummyRecommendation(messageId);

            chatMessageService.saveRecommendations(dummyData);

            return ResponseEntity.ok("더미 추천 데이터가 저장되었습니다. 메시지 ID: " + messageId);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("오류: " + e.getMessage());
        }
    }
}