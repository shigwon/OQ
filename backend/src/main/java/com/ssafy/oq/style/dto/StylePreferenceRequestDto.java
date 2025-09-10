package com.ssafy.oq.style.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StylePreferenceRequestDto {
    
    @NotEmpty(message = "스타일 카테고리 목록은 비어있을 수 없습니다.")
    private List<StylePreferenceItem> stylePreferences;
    
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StylePreferenceItem {
        
        @NotNull(message = "스타일 카테고리 ID는 필수입니다.")
        @Positive(message = "스타일 카테고리 ID는 양수여야 합니다.")
        private Integer styleCategoryId;
    }
}