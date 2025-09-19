package com.ssafy.oq.chat.service;

import com.ssafy.oq.chat.dto.ChatMessageRequestDto;
import com.ssafy.oq.chat.dto.ChatMessageResponseDto;
import com.ssafy.oq.chat.entity.ChatMessage;
import java.util.List;

public interface ChatMessageService {
    /**
     * 해당 회원의 해당 채팅방 메세지 전체 불러오기
     */
    public List<ChatMessage> getUserChatMessage(int chatSessionId);

    /**
     * 메세지 수정 가능하게 하기
     */
    public ChatMessageResponseDto updateMessage(ChatMessageRequestDto chatMessageRequestDto);

    /**
     * message 저장하기
     */
    public void createChatMessage(ChatMessage chatMessage);
}
