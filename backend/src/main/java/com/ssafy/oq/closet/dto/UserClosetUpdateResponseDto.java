package com.ssafy.oq.closet.dto;

import com.ssafy.oq.category.entity.Category;
import com.ssafy.oq.closet.entity.UserCloset;
import lombok.Builder;
import lombok.Getter;

import java.util.List;

@Getter
@Builder
public class UserClosetUpdateResponseDto {

    private List<Category> closetCategory;

    private String itemName;

    private String brand;

    private String color;

    private String size;

    private String material;

    private String itemImageUrl;

    private String tryOnImageUrl;

    private String notes;

    private Boolean isFavorite;

    public static UserClosetUpdateResponseDto fromEntity(UserCloset userCloset) {
        return UserClosetUpdateResponseDto.builder()
                .closetCategory(userCloset.getClosetCategory())
                .itemName(userCloset.getItemName())
                .brand(userCloset.getBrand())
                .color(userCloset.getColor())
                .size(userCloset.getSize())
                .material(userCloset.getMaterial())
                .itemImageUrl(userCloset.getItemImageUrl())
                .tryOnImageUrl(userCloset.getTryOnImageUrl())
                .notes(userCloset.getNotes())
                .isFavorite(userCloset.getIsFavorite())
                .build();
    }

}
