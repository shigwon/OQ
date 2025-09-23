package com.ssafy.oq.chat.dto;

import com.ssafy.oq.chat.entity.ClothingRecommendation;
import java.util.List;
import java.util.stream.Collectors;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ClothingRecommendationDto {
    private Integer setNumber;
    private List<RecommendationItemDto> items;

    public static ClothingRecommendationDto from(ClothingRecommendation recommendation) {
        return ClothingRecommendationDto.builder()
                .setNumber(recommendation.getSetNumber())
                .items(recommendation.getItems().stream()
                        .map(RecommendationItemDto::from)
                        .collect(Collectors.toList()))
                .build();
    }
}