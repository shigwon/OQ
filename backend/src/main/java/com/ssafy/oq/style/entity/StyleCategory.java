package com.ssafy.oq.style.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "style_categories")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StyleCategory {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "style_category_id")
    private Integer styleCategoryId;
    
    @Column(name = "category_name", length = 50, nullable = false, unique = true)
    private String categoryName;
    
    @Column(name = "display_name", length = 50, nullable = false)
    private String displayName;
    
    @Column(name = "description", length = 500)
    private String description;
    
    @Column(name = "is_active")
    @Builder.Default
    private Boolean isActive = true;
    
    @Column(name = "created_at", updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
    
    @Column(name = "updated_at")
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();
    
    @OneToMany(mappedBy = "styleCategory", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @Builder.Default
    private List<StyleImage> styleImages = new ArrayList<>();
    
    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
    
    public enum StyleType {
        CASUAL("캐주얼", "편안하고 일상적인 스타일"),
        STREET("스트릿", "개성 있고 트렌디한 스타일"),
        OUTDOOR("아웃도어/액티브", "활동적이고 실용적인 스타일"),
        FORMAL("포멀/비즈니스", "격식 있고 전문적인 스타일"),
        SPORTY("스포티", "운동복 기반의 스타일"),
        MODERN("모던", "세련되고 현대적인 스타일");
        
        private final String displayName;
        private final String description;
        
        StyleType(String displayName, String description) {
            this.displayName = displayName;
            this.description = description;
        }
        
        public String getDisplayName() {
            return displayName;
        }
        
        public String getDescription() {
            return description;
        }
    }
}