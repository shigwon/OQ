package com.ssafy.oq.chat.dto;

import com.ssafy.oq.chat.entity.ChatMessage;
import com.ssafy.oq.chat.entity.SenderType;
import java.time.LocalDateTime;
import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatMessageResponseDto {
    private int chatMessageId;
    private SenderType senderType;
    private String messageContent;
    private Boolean isRecommendation;
    private List<ClothingRecommendationDto> recommendations;
    private LocalDateTime createdAt;

    public static ChatMessageResponseDto from(ChatMessage chatMessage) {
        return ChatMessageResponseDto.builder()
                .chatMessageId(chatMessage.getChatMessageId())
                .senderType(chatMessage.getSenderType())
                .messageContent(chatMessage.getMessageContent())
                .isRecommendation(chatMessage.getIsRecommendation())
                .createdAt(chatMessage.getCreatedAt())
                .build();
    }

    public static ChatMessageResponseDto fromWithRecommendations(ChatMessage chatMessage,
                                                                  List<ClothingRecommendationDto> recommendations) {
        return ChatMessageResponseDto.builder()
                .chatMessageId(chatMessage.getChatMessageId())
                .senderType(chatMessage.getSenderType())
                .messageContent(chatMessage.getMessageContent())
                .isRecommendation(chatMessage.getIsRecommendation())
                .recommendations(recommendations)
                .createdAt(chatMessage.getCreatedAt())
                .build();
    }
}
