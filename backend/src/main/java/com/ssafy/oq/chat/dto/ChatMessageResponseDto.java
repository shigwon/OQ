package com.ssafy.oq.chat.dto;

import com.ssafy.oq.chat.entity.ChatMessage;
import com.ssafy.oq.chat.entity.SenderType;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatMessageResponseDto {
    private int chatMessageId;
    private SenderType senderType;
    private String messageContent;
    private LocalDateTime createdAt;

    public static ChatMessageResponseDto from(ChatMessage chatMessage) {
        return ChatMessageResponseDto.builder()
                .chatMessageId(chatMessage.getChatMessageId())
                .senderType(chatMessage.getSenderType())
                .messageContent(chatMessage.getMessageContent())
                .createdAt(chatMessage.getCreatedAt())
                .build();
    }
}
