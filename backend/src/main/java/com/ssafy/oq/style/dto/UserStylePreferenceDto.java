package com.ssafy.oq.style.dto;

import com.ssafy.oq.style.entity.UserStylePreference;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserStylePreferenceDto {
    
    private Integer preferenceId;
    private Integer userId;
    private Integer styleCategoryId;
    private String categoryName;
    private String displayName;
    private String description;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    public static UserStylePreferenceDto fromEntity(UserStylePreference userStylePreference) {
        return UserStylePreferenceDto.builder()
                .preferenceId(userStylePreference.getPreferenceId())
                .userId(userStylePreference.getUser().getUserId())
                .styleCategoryId(userStylePreference.getStyleCategory().getStyleCategoryId())
                .categoryName(userStylePreference.getStyleCategory().getCategoryName())
                .displayName(userStylePreference.getStyleCategory().getDisplayName())
                .description(userStylePreference.getStyleCategory().getDescription())
                .createdAt(userStylePreference.getCreatedAt())
                .updatedAt(userStylePreference.getUpdatedAt())
                .build();
    }
}