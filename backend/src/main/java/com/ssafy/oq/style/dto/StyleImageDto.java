package com.ssafy.oq.style.dto;

import com.ssafy.oq.style.entity.StyleImage;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StyleImageDto {
    
    private Integer styleImageId;
    private Integer styleCategoryId;
    private String categoryName;
    private String imageUrl;
    private String imageName;
    private String description;
    private Integer displayOrder;
    private Boolean isActive;
    
    public static StyleImageDto fromEntity(StyleImage styleImage) {
        return StyleImageDto.builder()
                .styleImageId(styleImage.getStyleImageId())
                .styleCategoryId(styleImage.getStyleCategory().getStyleCategoryId())
                .categoryName(styleImage.getStyleCategory().getCategoryName())
                .imageUrl(styleImage.getImageUrl())
                .imageName(styleImage.getImageName())
                .description(styleImage.getDescription())
                .displayOrder(styleImage.getDisplayOrder())
                .isActive(styleImage.getIsActive())
                .build();
    }
}