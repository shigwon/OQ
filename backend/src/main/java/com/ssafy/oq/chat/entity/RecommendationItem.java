package com.ssafy.oq.chat.entity;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Lob;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Table(name = "recommendation_items")
public class RecommendationItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "item_id")
    private Integer itemId;

    @ManyToOne
    @JoinColumn(name = "recommendation_id")
    @JsonBackReference
    private ClothingRecommendation clothingRecommendation;

    @Column(name = "clothing_type")
    private String clothingType;

    @Column(name = "category_name")
    private String categoryName;  // coat, jacket, t-shirt, bottom 등

    @Column(name = "color")
    private String color;         // Black, White, Gray, Red 등

    @Column(name = "material")
    private String material;      // Cotton, Wool, Polyester 등

    @Column(name = "filename")
    private String filename;

    @Lob
    @Column(name = "image_base64", columnDefinition = "LONGTEXT")
    private String imageBase64;
}