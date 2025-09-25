package com.ssafy.oq.chat.service;

import com.ssafy.oq.chat.dto.ChatMessageRequestDto;
import com.ssafy.oq.chat.dto.ChatMessageResponseDto;
import com.ssafy.oq.chat.dto.SaveRecommendationRequestDto;
import com.ssafy.oq.chat.dto.UpdateRecommendationImagesRequestDto;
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
    public ChatMessage createChatMessage(ChatMessage chatMessage);

    /**
     * 옷 추천 정보 저장하기
     */
    public void saveRecommendations(SaveRecommendationRequestDto requestDto);

    /**
     * 메시지와 추천 정보 함께 가져오기
     */
    public ChatMessageResponseDto getMessageWithRecommendations(int chatMessageId);

    /**
     * 추천 이미지 업데이트하기
     */
    public void updateRecommendationImages(int chatMessageId, int setNumber, UpdateRecommendationImagesRequestDto requestDto);
}
