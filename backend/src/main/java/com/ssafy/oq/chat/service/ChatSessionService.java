package com.ssafy.oq.chat.service;

import com.ssafy.oq.chat.dto.ChatSessionResponseDto;
import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.user.entity.User;
import java.util.List;

public interface ChatSessionService {
    /**
     * 채팅 세션 목록 가져오기
     */
    public List<ChatSession> getChatSessionList(User user);

    /**
     * 채팅 새션 생성
     */
    public ChatSessionResponseDto createChatSession(User user);

    /**
     * 채팅 방 상세
     */
    public ChatSessionResponseDto getChatSessionById(Integer sessionId);

    /**
     * 채팅 세션 엔티티 조회
     */
    public ChatSession getChatSessionEntityById(Integer sessionId);

    /**
     * 채팅 세션 삭제
     */
    void deleteChatSession(Integer sessionId, User user);

    /**
     * 채팅 세션 제목 수정
     */
    ChatSessionResponseDto updateSessionTitle(Integer sessionId, User user, String newTitle);

    /**
     * 채팅 세션 제목 자동 생성
     */
    ChatSessionResponseDto generateSessionTitle(Integer sessionId, User user);

}
