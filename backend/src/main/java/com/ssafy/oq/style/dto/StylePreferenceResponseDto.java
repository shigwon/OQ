package com.ssafy.oq.style.dto;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StylePreferenceResponseDto {
    
    private Integer userId;
    private String nickName;
    private String name;
    private List<UserStylePreferenceDto> stylePreferences;
    private Integer totalPreferences;
    
    @Getter
    @Setter
    @NoArgsConstructor
@AllArgsConstructor
    @Builder
    public static class StyleSurveyResponseDto {
        
        private String message;
        private Integer totalSelectedStyles;
        private List<UserStylePreferenceDto> selectedStyles;
        private Boolean isCompleted;
        
        public static StyleSurveyResponseDto success(String message, List<UserStylePreferenceDto> selectedStyles) {
            return StyleSurveyResponseDto.builder()
                    .message(message)
                    .totalSelectedStyles(selectedStyles.size())
                    .selectedStyles(selectedStyles)
                    .isCompleted(true)
                    .build();
        }
        
        public static StyleSurveyResponseDto error(String message) {
            return StyleSurveyResponseDto.builder()
                    .message(message)
                    .totalSelectedStyles(0)
                    .isCompleted(false)
                    .build();
        }
    }
}