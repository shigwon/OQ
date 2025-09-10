package com.ssafy.oq.style.dto;

import com.ssafy.oq.style.entity.StyleCategory;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StyleCategoryDto {
    
    private Integer styleCategoryId;
    private String categoryName;
    private String displayName;
    private String description;
    private Boolean isActive;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<StyleImageDto> styleImages;
    
    public static StyleCategoryDto fromEntity(StyleCategory styleCategory) {
        StyleCategoryDto dto = StyleCategoryDto.builder()
                .styleCategoryId(styleCategory.getStyleCategoryId())
                .categoryName(styleCategory.getCategoryName())
                .displayName(styleCategory.getDisplayName())
                .description(styleCategory.getDescription())
                .isActive(styleCategory.getIsActive())
                .createdAt(styleCategory.getCreatedAt())
                .updatedAt(styleCategory.getUpdatedAt())
                .build();
        
        if (styleCategory.getStyleImages() != null) {
            dto.setStyleImages(styleCategory.getStyleImages().stream()
                    .filter(image -> image.getIsActive())
                    .map(StyleImageDto::fromEntity)
                    .collect(Collectors.toList()));
        }
        
        return dto;
    }
    
    public StyleCategory toEntity() {
        return StyleCategory.builder()
                .styleCategoryId(this.styleCategoryId)
                .categoryName(this.categoryName)
                .displayName(this.displayName)
                .description(this.description)
                .isActive(this.isActive)
                .build();
    }
}