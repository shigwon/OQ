package com.ssafy.oq.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClothingHistoryResponseDto {

    private boolean success;

    private List<HistoryItem> history;

    private Integer count;

    private String error;

    private String detail;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class HistoryItem {
        private Integer outfitId;
        private String outfitName;
        private Integer sessionId;
        private String occasion;
        private String season;
        private String weather;
        private Integer rating;
        private Boolean isSaved;
        private LocalDateTime createdAt;
    }
}