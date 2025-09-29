package com.ssafy.oq.outfit.entity;

import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.style.entity.StyleCategory;
import com.ssafy.oq.user.entity.User;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "outfit_recommendations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OutfitRecommendation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "outfit_id")
    private Integer outfitId;

    @Column(name = "outfit_name", nullable = false)
    private String outfitName;

    @Column(name = "occasion", nullable = false)
    private String occasion;

    @Column(name = "season", nullable = false)
    private String season;

    @Column(name = "weather", nullable = false)
    private String weather;

    @Column(name = "rating")
    private Integer rating;

    @Column(name = "is_saved")
    @Builder.Default
    private Boolean isSaved = false;

    @Column(name = "created_at", updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false)
    private ChatSession chatSession;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "style_category_id", nullable = false)
    private StyleCategory styleCategory;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
