package com.ssafy.oq.outfit.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OutfitRecommendationResponseDto {

    private Integer outfitId;
    private String outfitName;
    private String occasion;
    private String season;
    private String weather;
    private Integer rating;
    private Boolean isSaved;
    private LocalDateTime createdAt;

    private Integer userId;
    private String userNickName;

    private Integer sessionId;
    private String sessionTitle;

    private Integer styleCategoryId;
    private String styleCategoryName;

    private List<OutfitItemResponseDto> outfitItems;
}