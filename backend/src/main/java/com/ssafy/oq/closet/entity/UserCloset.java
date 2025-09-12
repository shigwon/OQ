package com.ssafy.oq.closet.entity;

import com.ssafy.oq.category.entity.Category;
import com.ssafy.oq.user.entity.User;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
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
    private User user;

    @OneToOne(cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id") // 외래키 컬럼 지정
    private Category closetCategory;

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

    private String notes;

    @Column(name = "is_favorite")
    private boolean isFavorite;

    @Column(name = "created_at", updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

}
