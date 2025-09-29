package com.ssafy.oq.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiResponseDto {

    private boolean success;

    private String message;

    private Integer flag;

    private String fullResponse;

    private List<String> imagePaths;

    private Integer imagesCount;

    private String sessionId;

    private Map<String, Object> recommendationData;

    private String error;

    private String detail;
}