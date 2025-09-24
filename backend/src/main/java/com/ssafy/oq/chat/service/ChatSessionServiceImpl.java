package com.ssafy.oq.chat.service;

import com.ssafy.oq.ai.service.KafkaAiService;
import com.ssafy.oq.chat.dto.ChatSessionResponseDto;
import com.ssafy.oq.chat.entity.ChatMessage;
import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.chat.repository.ChatMessageRepository;
import com.ssafy.oq.chat.repository.ChatSessionRepository;
import com.ssafy.oq.user.entity.User;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
@Slf4j
public class ChatSessionServiceImpl implements ChatSessionService{

    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final KafkaAiService kafkaAiService;

    @Override
    public List<ChatSession> getChatSessionList(User user) {
        return chatSessionRepository.findAllByUser(user);
    }

    @Override
    @Transactional
    public ChatSessionResponseDto createChatSession(User user) {
        ChatSession chatSession = ChatSession.builder()
                .user(user)
                .isActive(true)
                .build();

        ChatSession savedSession = chatSessionRepository.save(chatSession);
        return convertToResponseDto(savedSession);
    }

    private ChatSessionResponseDto convertToResponseDto(ChatSession chatSession) {
        return ChatSessionResponseDto.builder()
                .chatSessionId(chatSession.getChatSessionId())
                .chatSessionTitle(chatSession.getSessionTitle())
                .isActive(chatSession.getIsActive())
                .createdAt(chatSession.getCreatedAt())
                .updatedAt(chatSession.getUpdatedAt())
                .userId(chatSession.getUser().getUserId())
                .build();
    }

    @Override
    public ChatSessionResponseDto getChatSessionById(Integer sessionId) {
        ChatSession chatSession = chatSessionRepository.findByChatSessionId(sessionId);
        if (chatSession == null) {
            throw new RuntimeException("채팅 세션을 찾을 수 없습니다: " + sessionId);
        }
        return convertToResponseDto(chatSession);
    }

    @Override
    public ChatSession getChatSessionEntityById(Integer sessionId) {
        ChatSession chatSession = chatSessionRepository.findByChatSessionId(sessionId);
        if (chatSession == null) {
            throw new RuntimeException("채팅 세션을 찾을 수 없습니다: " + sessionId);
        }
        return chatSession;
    }

    @Override
    @Transactional
    public void deleteChatSession(Integer sessionId, User user) {
        ChatSession chatSession = chatSessionRepository.findByChatSessionId(sessionId);
        if (chatSession == null) {
            throw new RuntimeException("채팅 세션을 찾을 수 없습니다: " + sessionId);
        }

        if (!chatSession.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("해당 채팅 세션을 삭제할 권한이 없습니다.");
        }

        chatSessionRepository.deleteById(sessionId);
    }

    @Override
    @Transactional
    public ChatSessionResponseDto updateSessionTitle(Integer sessionId, User user, String newTitle) {
        ChatSession chatSession = chatSessionRepository.findByChatSessionId(sessionId);
        if (chatSession == null) {
            throw new RuntimeException("채팅 세션을 찾을 수 없습니다: " + sessionId);
        }

        if (!chatSession.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("해당 채팅 세션을 수정할 권한이 없습니다.");
        }

        chatSession.updateSessionTitle(newTitle);
        ChatSession updatedSession = chatSessionRepository.save(chatSession);
        return convertToResponseDto(updatedSession);
    }

    @Override
    @Transactional
    public ChatSessionResponseDto generateSessionTitle(Integer sessionId, User user) {
        ChatSession chatSession = chatSessionRepository.findByChatSessionId(sessionId);
        if (chatSession == null) {
            throw new RuntimeException("채팅 세션을 찾을 수 없습니다: " + sessionId);
        }

        if (!chatSession.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("해당 채팅 세션에 접근할 권한이 없습니다.");
        }

        // 해당 세션의 최근 메시지들 가져오기 (최대 5개)
        List<ChatMessage> messages = chatMessageRepository.findByChatSessionOrderByCreatedAtDesc(chatSession)
                .stream()
                .limit(5)
                .collect(Collectors.toList());

        if (messages.isEmpty()) {
            // 메시지가 없으면 기본 제목 설정
            chatSession.updateSessionTitle("새 대화");
            ChatSession updatedSession = chatSessionRepository.save(chatSession);
            return convertToResponseDto(updatedSession);
        }

        // AI를 통해 제목 생성
        String generatedTitle = generateTitleWithAI(messages);

        chatSession.updateSessionTitle(generatedTitle);
        ChatSession updatedSession = chatSessionRepository.save(chatSession);

        log.info("자동 생성된 채팅 제목: sessionId={}, title={}", sessionId, generatedTitle);
        return convertToResponseDto(updatedSession);
    }

    private String generateTitleWithAI(List<ChatMessage> messages) {
        try {
            // 최근 메시지들을 문자열로 변환
            String conversationContext = messages.stream()
                    .map(msg -> msg.getSenderType() + ": " + msg.getMessageContent())
                    .collect(Collectors.joining("\n"));

            // AI 요청 데이터 구성
            Map<String, Object> aiRequest = new HashMap<>();
            aiRequest.put("action", "summarize_title");
            aiRequest.put("conversation", conversationContext);
            aiRequest.put("title_type", "situation");
            aiRequest.put("instructions", "옷 추천 상황을 요약하여 제목 생성");

            // Kafka를 통해 AI 서버에 요청
            Map<String, Object> response = kafkaAiService.forwardRequestViaKafka(aiRequest);

            if (response != null && response.containsKey("title")) {
                return (String) response.get("title");
            } else {
                // AI 응답이 없으면 첫 메시지 기반으로 제목 생성
                String firstMessage = messages.get(messages.size() - 1).getMessageContent();
                return firstMessage.length() > 30 ?
                    firstMessage.substring(0, 30) : firstMessage;
            }
        } catch (Exception e) {
            log.error("AI 제목 생성 실패, 기본 제목 사용", e);
            // 에러 발생 시 첫 메시지를 제목으로 사용
            String firstMessage = messages.get(messages.size() - 1).getMessageContent();
            return firstMessage.length() > 30 ?
                firstMessage.substring(0, 30) : firstMessage;
        }
    }
}
