package com.ssafy.oq.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.validation.constraints.NotNull;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiRequestDto {

    @NotNull(message = "사용자 ID는 필수입니다")
    private Integer userId;

    @NotNull(message = "세션 ID는 필수입니다")
    private Integer sessionId;

    private String message;

    private String occasion;

    private String weather;

    private String season;

    private Map<String, Object> additionalData;
}