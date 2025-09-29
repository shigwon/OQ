package com.ssafy.oq.outfit.dto;

import com.ssafy.oq.category.entity.Category;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OutfitItemResponseDto {

    private Integer outfitItemId;
    private Integer outfitId;
    private String itemType;
    private String externalItemUrl;
    private String externalItemName;
    private Integer displayOrder;

    private Integer closetId;
    private String clothingName;
    private String clothingImage;
    private String brand;
    private List<Category> categories;
}