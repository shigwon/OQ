package com.ssafy.oq.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClothingSelectionResponseDto {

    private boolean success;

    private String message;

    private Integer outfitId;

    private String selectedImagePath;

    private String outfitName;

    private String occasion;

    private String season;

    private String weather;

    private Integer rating;

    private Boolean isSaved;

    private LocalDateTime createdAt;

    private String error;

    private String detail;
}