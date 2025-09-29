package com.ssafy.oq.closet.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.ssafy.oq.category.entity.Category;
import com.ssafy.oq.closet.dto.UserClosetUpdateRequestDto;
import com.ssafy.oq.user.entity.User;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Generated;
import lombok.Getter;
import lombok.NoArgsConstructor;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Table(name = "user_closet")
@Entity
@Builder
public class UserCloset {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public int userClosetId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private User user;

    @Column(name = "category_name")
    private String categoryName;

    @Column(name = "item_name")
    private String itemName;

    private String brand;

    private String color;

    private String size;

    private String material;

    @Column(name = "purchase_date")
    private Date purchaseDate;

    @Column(name = "item_image_url")
    private String itemImageUrl;

    @Column(name = "try_on_image_url")
    private String tryOnImageUrl;

    private String notes;

    @Column(name = "is_favorite")
    private Boolean isFavorite;

    @Column(name = "set_id")
    private String setId;

    @Column(name = "set_name")
    private String setName;

    public String getSetId() {
        return setId;
    }

    public String getSetName() {
        return setName;
    }

    public String getTryOnImageUrl() {
        return tryOnImageUrl;
    }

    @Column(name = "created_at", updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    public void updateFrom(UserClosetUpdateRequestDto source) {
        if (source.getCategoryName() != null) {
            this.categoryName = source.getCategoryName();
        }
        if (source.getItemName() != null) {
            this.itemName = source.getItemName();
        }
        if (source.getBrand() != null) {
            this.brand = source.getBrand();
        }
        if (source.getColor() != null) {
            this.color = source.getColor();
        }
        if (source.getSize() != null) {
            this.size = source.getSize();
        }
        if (source.getMaterial() != null) {
            this.material = source.getMaterial();
        }
        if (source.getItemImageUrl() != null) {
            this.itemImageUrl = source.getItemImageUrl();
        }
        if (source.getTryOnImageUrl() != null) {
            this.tryOnImageUrl = source.getTryOnImageUrl();
        }
        if (source.getNotes() != null) {
            this.notes = source.getNotes();
        }
        if (source.getIsFavorite() != null) {
            this.isFavorite = source.getIsFavorite();
        }
        if (source.getSetId() != null) {
            this.setId = source.getSetId();
        }
        if (source.getSetName() != null) {
            this.setName = source.getSetName();
        }
        this.updatedAt = LocalDateTime.now();
    }

    public void toggleFavorite(){
        if(this.isFavorite==null){
            this.isFavorite = true;
        }else{
            this.isFavorite = !this.isFavorite;
        }
    }

    public void setItemImageUrl(String itemImageUrl) {
        this.itemImageUrl = itemImageUrl;
    }

    public void setTryOnImageUrl(String tryOnImageUrl) {
        this.tryOnImageUrl = tryOnImageUrl;
    }
}
