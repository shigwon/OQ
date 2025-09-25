package com.ssafy.oq.chat.dto;

import java.util.List;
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
public class SaveRecommendationRequestDto {
    private Integer chatMessageId;
    private List<RecommendationSetDto> sets;

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecommendationSetDto {
        private Integer setNumber;
        private String title;
        private String description;
        private String stylingTips;
        private String tpoReason;
        private List<RecommendationItemRequestDto> items;
    }

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecommendationItemRequestDto {
        private String clothingType;
        private String filename;
        private String imageBase64;
    }
}