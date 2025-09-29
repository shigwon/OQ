package com.ssafy.oq.image.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ImageUploadResponseDto {
    private String imageUrl;
    private String message;
    
    public static ImageUploadResponseDto success(String imageUrl) {
        return ImageUploadResponseDto.builder()
                .imageUrl(imageUrl)
                .message("Image uploaded successfully")
                .build();
    }
}