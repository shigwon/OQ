package com.ssafy.oq.closet.dto;

import com.ssafy.oq.category.entity.Category;
import com.ssafy.oq.closet.entity.UserCloset;
import com.ssafy.oq.user.entity.User;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.Date;
import java.util.List;

@Getter
@Builder
public class UserClosetDto {

    public int userClosetId;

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

    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime updatedAt = LocalDateTime.now();

    public static UserClosetDto toEntity(UserCloset userCloset){
        return   UserClosetDto.builder()
                .userClosetId(userCloset.userClosetId)
                .user(userCloset.getUser())
                .brand(userCloset.getBrand())
                .closetCategory(userCloset.getClosetCategory())
                .color(userCloset.getColor())
                .createdAt(userCloset.getCreatedAt())
                .notes(userCloset.getNotes())
                .size(userCloset.getSize())
                .isFavorite(userCloset.getIsFavorite())
                .itemImageUrl(userCloset.getItemImageUrl())
                .tryOnImageUrl(userCloset.getTryOnImageUrl())
                .setId(userCloset.getSetId())
                .setName(userCloset.getSetName())
                .updatedAt(userCloset.getUpdatedAt())
                .material(userCloset.getMaterial())
                .purchaseDate(userCloset.getPurchaseDate())
                .itemName(userCloset.getItemName())
                .build();

    }
}
