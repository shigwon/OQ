package com.ssafy.oq.chat.dto;

import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatSessionResponseDto {
    private int chatSessionId;
    private int userId;
    private String chatSessionTitle;
    private Boolean isActive;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
