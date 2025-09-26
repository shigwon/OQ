package com.ssafy.oq.closet.dto;

import com.ssafy.oq.category.entity.Category;
import com.ssafy.oq.closet.entity.UserCloset;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Builder
public class UserClosetUpdateRequestDto {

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

    private String setId;

    private String setName;

    public UserCloset toEntity(UserCloset existingUserCloset) {
        return UserCloset.builder()
                .userClosetId(existingUserCloset.getUserClosetId())
                .user(existingUserCloset.getUser())
                .closetCategory(this.closetCategory != null ? this.closetCategory : existingUserCloset.getClosetCategory())
                .itemName(this.itemName != null ? this.itemName : existingUserCloset.getItemName())
                .brand(this.brand != null ? this.brand : existingUserCloset.getBrand())
                .color(this.color != null ? this.color : existingUserCloset.getColor())
                .size(this.size != null ? this.size : existingUserCloset.getSize())
                .material(this.material != null ? this.material : existingUserCloset.getMaterial())
                .purchaseDate(existingUserCloset.getPurchaseDate())
                .itemImageUrl(this.itemImageUrl != null ? this.itemImageUrl : existingUserCloset.getItemImageUrl())
                .tryOnImageUrl(this.tryOnImageUrl != null ? this.tryOnImageUrl : existingUserCloset.getTryOnImageUrl())
                .notes(this.notes != null ? this.notes : existingUserCloset.getNotes())
                .isFavorite(this.isFavorite != null ? this.isFavorite : existingUserCloset.getIsFavorite())
                .setId(this.setId != null ? this.setId : existingUserCloset.getSetId())
                .setName(this.setName != null ? this.setName : existingUserCloset.getSetName())
                .createdAt(existingUserCloset.getCreatedAt())
                .updatedAt(LocalDateTime.now())
                .build();
    }

}
