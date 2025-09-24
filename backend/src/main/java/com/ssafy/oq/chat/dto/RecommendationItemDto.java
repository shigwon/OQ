package com.ssafy.oq.chat.dto;

import com.ssafy.oq.chat.entity.RecommendationItem;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class RecommendationItemDto {
    private String clothingType;
    private String filename;
    private String imageBase64;

    public static RecommendationItemDto from(RecommendationItem item) {
        return RecommendationItemDto.builder()
                .clothingType(item.getClothingType())
                .filename(item.getFilename())
                .imageBase64(item.getImageBase64())
                .build();
    }
}