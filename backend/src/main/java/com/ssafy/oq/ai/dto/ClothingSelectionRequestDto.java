package com.ssafy.oq.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClothingSelectionRequestDto {

    @NotNull(message = "사용자 ID는 필수입니다")
    private Integer userId;

    @NotNull(message = "세션 ID는 필수입니다")
    private String sessionId;

    @NotNull(message = "선택된 이미지 인덱스는 필수입니다")
    @Min(value = 0, message = "이미지 인덱스는 0 이상이어야 합니다")
    @Max(value = 10, message = "이미지 인덱스는 10 이하여야 합니다")
    private Integer selectedImageIndex;

    private String selectedImagePath;

    private String outfitName;

    private String occasion;

    private String season;

    private String weather;
}