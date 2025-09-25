package com.ssafy.oq.chat.controller;

import com.ssafy.oq.chat.dto.ChatMessageRequestDto;
import com.ssafy.oq.chat.dto.ChatMessageResponseDto;
import com.ssafy.oq.chat.dto.ChatSessionResponseDto;
import com.ssafy.oq.chat.dto.SaveRecommendationRequestDto;
import com.ssafy.oq.chat.dto.UpdateRecommendationImagesRequestDto;
import com.ssafy.oq.chat.entity.ChatMessage;
import com.ssafy.oq.chat.service.ChatMessageService;
import com.ssafy.oq.chat.service.ChatSessionService;
import com.ssafy.oq.user.entity.User;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatMessageController {

    private final ChatMessageService chatMessageService;
    private final ChatSessionService chatSessionService;

    /**
     * 전체 메세지 조회
     */
    @GetMapping("/session/{session-id}/messages")
    public ResponseEntity<List<ChatMessage>> getUserChatMessage(
            @PathVariable(name = "session-id") int sessionId, @AuthenticationPrincipal User user) {
        try {
            ChatSessionResponseDto chatSession = chatSessionService.getChatSessionById(sessionId);
            if (chatSession.getUserId() != user.getUserId()) {
                return ResponseEntity.status(403).build();
            }
            return ResponseEntity.ok(chatMessageService.getUserChatMessage(sessionId));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * 메세지 수정
     */
    @PatchMapping("/sessions/{session-id}/messages/{message-id}")
    public ResponseEntity<ChatMessageResponseDto> updateChatMessage(
            @PathVariable(name = "session-id") int sessionId,
            @PathVariable(name = "message-id") int messageId,
            @RequestBody ChatMessageRequestDto chatMessageRequestDto,
            @AuthenticationPrincipal User user) {

        ChatSessionResponseDto chatSession = chatSessionService.getChatSessionById(sessionId);
        if (chatSession.getUserId() != user.getUserId()) {
            return ResponseEntity.status(403).build();
        }

        chatMessageRequestDto.setChatMessageId(messageId);
        ChatMessageRequestDto requestDto = chatMessageRequestDto;
        requestDto.setChatMessageId(messageId);
        ChatMessageResponseDto response = chatMessageService.updateMessage(requestDto);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/recommendations")
    public ResponseEntity<Void> saveRecommendations(
            @RequestBody SaveRecommendationRequestDto requestDto,
            @AuthenticationPrincipal User user) {
        try {
            chatMessageService.saveRecommendations(requestDto);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/messages/{message-id}/recommendations")
    public ResponseEntity<ChatMessageResponseDto> getMessageWithRecommendations(
            @PathVariable(name = "message-id") String messageId,
            @AuthenticationPrincipal User user) {
        try {
            // String ID를 Integer로 변환 시도
            Integer realMessageId;

            try {
                realMessageId = Integer.parseInt(messageId);
            } catch (NumberFormatException e) {
                // timestamp 형식의 ID인 경우, 실제 DB ID를 찾을 수 없으므로 404 반환
                return ResponseEntity.notFound().build();
            }

            ChatMessageResponseDto response = chatMessageService.getMessageWithRecommendations(realMessageId);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PutMapping("/messages/{message-id}/recommendations/{set-number}/images")
    public ResponseEntity<Void> updateRecommendationImages(
            @PathVariable(name = "message-id") String messageId,
            @PathVariable(name = "set-number") Integer setNumber,
            @RequestBody UpdateRecommendationImagesRequestDto requestDto,
            @AuthenticationPrincipal User user) {
        try {
            // String ID를 Integer로 변환 시도
            Integer realMessageId;

            try {
                realMessageId = Integer.parseInt(messageId);
            } catch (NumberFormatException e) {
                return ResponseEntity.badRequest().build();
            }

            chatMessageService.updateRecommendationImages(realMessageId, setNumber, requestDto);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }
}
