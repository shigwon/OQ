package com.ssafy.oq.chat.dto;

import com.ssafy.oq.chat.entity.SenderType;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Builder
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class ChatMessageRequestDto {
    private int chatMessageId;
    private SenderType senderType;
    private int chatSessionId;
    private String messageContent;
    private LocalDateTime createdAt;
}
