package com.ssafy.oq.chat.dto;

import com.ssafy.oq.chat.entity.RecommendationItem;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class RecommendationItemDto {
    private String clothingType;
    private String categoryName;
    private String color;
    private String material;
    private String filename;
    private String imageBase64;

    public static RecommendationItemDto from(RecommendationItem item) {
        return RecommendationItemDto.builder()
                .clothingType(item.getClothingType())
                .categoryName(item.getCategoryName())
                .color(item.getColor())
                .material(item.getMaterial())
                .filename(item.getFilename())
                .imageBase64(item.getImageBase64())
                .build();
    }
}