package com.ssafy.oq.outfit.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OutfitItemRequestDto {

    @NotNull(message = "코디 추천 ID는 필수입니다")
    private Integer outfitId;

    private Integer closetId;

    private String itemType;

    private String externalItemUrl;

    private String externalItemName;

    @Min(value = 0, message = "표시 순서는 0 이상이어야 합니다")
    private Integer displayOrder;
}