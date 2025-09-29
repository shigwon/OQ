package com.ssafy.oq.outfit.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OutfitRecommendationRequestDto {

    @NotBlank(message = "코디 이름은 필수입니다")
    private String outfitName;

    @NotBlank(message = "상황은 필수입니다")
    private String occasion;

    @NotBlank(message = "계절은 필수입니다")
    private String season;

    @NotBlank(message = "날씨는 필수입니다")
    private String weather;

    @Min(value = 1, message = "평점은 1 이상이어야 합니다")
    @Max(value = 5, message = "평점은 5 이하여야 합니다")
    private Integer rating;

    private Boolean isSaved;

    @NotNull(message = "채팅 세션 ID는 필수입니다")
    private Integer sessionId;

    @NotNull(message = "스타일 카테고리 ID는 필수입니다")
    private Integer styleCategoryId;
}