package com.ssafy.oq.closet.dto;

import com.ssafy.oq.category.entity.Category;
import com.ssafy.oq.closet.entity.UserCloset;
import com.ssafy.oq.user.entity.User;
import jakarta.persistence.Column;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.Date;
import java.util.List;

@Getter
@Builder
public class UserClosetAddRequestDto {

    public User user;

    public List<Category> closetCategory;

    public String itemName;

    public String brand;

    public String color;

    private String size;

    private String material;

    private Date purchaseDate;

    private String itemImageUrl;

    private String tryOnImageUrl;

    private String notes;

    private Boolean isFavorite;

    private String setId;

    private String setName;

    public UserCloset toEntity() {
        return UserCloset.builder()
                .user(this.user)
                .closetCategory(this.closetCategory)
                .itemName(this.itemName)
                .brand(this.brand)
                .color(this.color)
                .size(this.size)
                .material(this.material)
                .purchaseDate(this.purchaseDate)
                .itemImageUrl(this.itemImageUrl)
                .tryOnImageUrl(this.tryOnImageUrl)
                .notes(this.notes)
                .isFavorite(this.isFavorite != null ? this.isFavorite : false)
                .setId(this.setId)
                .setName(this.setName)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
    }
}
