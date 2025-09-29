package com.ssafy.oq.closet.dto;

import com.ssafy.oq.category.entity.Category;
import com.ssafy.oq.user.entity.User;
import lombok.Builder;
import lombok.Getter;

import java.util.Date;
import java.util.List;

@Getter
@Builder
public class UserClosetAddResponseDto {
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
}
