package com.ssafy.oq.chat.controller;

import com.ssafy.oq.chat.dto.ChatMessageResponseDto;
import com.ssafy.oq.chat.dto.SaveRecommendationRequestDto;
import com.ssafy.oq.chat.entity.ChatMessage;
import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.chat.entity.SenderType;
import com.ssafy.oq.chat.repository.ChatMessageRepository;
import com.ssafy.oq.chat.repository.ChatSessionRepository;
import com.ssafy.oq.chat.service.ChatMessageService;
import com.ssafy.oq.chat.service.DummyRecommendationService;
import com.ssafy.oq.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/test-data")
@RequiredArgsConstructor
public class TestDataController {

    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ChatMessageService chatMessageService;
    private final DummyRecommendationService dummyRecommendationService;

    @PostMapping("/create-test-recommendation")
    public ResponseEntity<Map<String, Object>> createTestRecommendation(
            @AuthenticationPrincipal User user) {

        Map<String, Object> result = new HashMap<>();

        try {
            // 1. 현재 사용자의 최신 세션 찾기
            List<ChatSession> sessions = chatSessionRepository.findAllByUser(user);
            if (sessions.isEmpty()) {
                result.put("error", "채팅 세션이 없습니다");
                return ResponseEntity.badRequest().body(result);
            }

            ChatSession latestSession = sessions.get(sessions.size() - 1);

            // 2. AI 추천 메시지 생성
            ChatMessage aiMessage = ChatMessage.builder()
                    .chatSession(latestSession)
                    .senderType(SenderType.AI)
                    .messageContent("테스트 추천 메시지입니다. 세트 1, 2, 3을 추천합니다.")
                    .isRecommendation(true)
                    .build();

            ChatMessage savedMessage = chatMessageRepository.save(aiMessage);

            // 3. 더미 추천 데이터 저장
            SaveRecommendationRequestDto dummyData =
                    dummyRecommendationService.createDummyRecommendation(savedMessage.getChatMessageId());

            chatMessageService.saveRecommendations(dummyData);

            // 4. 결과 반환
            result.put("messageId", savedMessage.getChatMessageId());
            result.put("sessionId", latestSession.getChatSessionId());
            result.put("message", "테스트 데이터가 성공적으로 생성되었습니다");
            result.put("instruction", "이제 채팅 페이지를 새로고침하면 '옷 추천 보기' 버튼이 표시됩니다");

            return ResponseEntity.ok(result);

        } catch (Exception e) {
            result.put("error", e.getMessage());
            return ResponseEntity.internalServerError().body(result);
        }
    }

    @GetMapping("/check-recommendations")
    public ResponseEntity<Map<String, Object>> checkRecommendations(
            @AuthenticationPrincipal User user) {

        Map<String, Object> result = new HashMap<>();

        try {
            // 사용자의 모든 추천 메시지 찾기
            List<ChatSession> sessions = chatSessionRepository.findAllByUser(user);

            for (ChatSession session : sessions) {
                List<ChatMessage> messages = chatMessageRepository.findAllByChatSession(session);

                for (ChatMessage message : messages) {
                    if (Boolean.TRUE.equals(message.getIsRecommendation())) {
                        result.put("foundMessageId", message.getChatMessageId());
                        result.put("sessionId", session.getChatSessionId());

                        // 해당 메시지의 추천 데이터 조회
                        try {
                            ChatMessageResponseDto response =
                                chatMessageService.getMessageWithRecommendations(message.getChatMessageId());
                            result.put("hasRecommendations", response.getRecommendations() != null);
                            result.put("recommendationCount",
                                response.getRecommendations() != null ? response.getRecommendations().size() : 0);
                        } catch (Exception e) {
                            result.put("recommendationError", e.getMessage());
                        }

                        return ResponseEntity.ok(result);
                    }
                }
            }

            result.put("message", "추천 메시지가 없습니다");
            return ResponseEntity.ok(result);

        } catch (Exception e) {
            result.put("error", e.getMessage());
            return ResponseEntity.internalServerError().body(result);
        }
    }
}