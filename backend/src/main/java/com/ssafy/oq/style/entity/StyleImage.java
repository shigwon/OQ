package com.ssafy.oq.style.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "style_images")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StyleImage {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "style_image_id")
    private Integer styleImageId;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "style_category_id", nullable = false)
    private StyleCategory styleCategory;
    
    @Column(name = "image_url", nullable = false)
    private String imageUrl;
    
    @Column(name = "image_name", length = 100)
    private String imageName;
    
    @Column(name = "description", length = 500)
    private String description;
    
    @Column(name = "display_order")
    @Builder.Default
    private Integer displayOrder = 0;
    
    @Column(name = "is_active")
    @Builder.Default
    private Boolean isActive = true;
    
    @Column(name = "created_at", updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
    
    @Column(name = "updated_at")
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();
    
    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
}