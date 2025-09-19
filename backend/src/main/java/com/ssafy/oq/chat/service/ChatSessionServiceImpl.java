package com.ssafy.oq.chat.service;

import com.ssafy.oq.chat.dto.ChatSessionResponseDto;
import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.chat.repository.ChatSessionRepository;
import com.ssafy.oq.user.entity.User;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ChatSessionServiceImpl implements ChatSessionService{

    private final ChatSessionRepository chatSessionRepository;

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
}
