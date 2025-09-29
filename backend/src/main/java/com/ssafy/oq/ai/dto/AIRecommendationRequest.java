package com.ssafy.oq.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AIRecommendationRequest {
    private Integer messageId;
    private String userInput;
    private boolean finalRecommendation;
}