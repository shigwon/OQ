package com.ssafy.oq.outfit.repository;

import com.ssafy.oq.outfit.entity.OutfitRecommendation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OutfitRecommendationRepository extends JpaRepository<OutfitRecommendation, Integer> {

    List<OutfitRecommendation> findByUserUserIdOrderByCreatedAtDesc(Integer userId);

    List<OutfitRecommendation> findByUserUserIdAndIsSavedTrueOrderByCreatedAtDesc(Integer userId);

    List<OutfitRecommendation> findByChatSessionChatSessionIdOrderByCreatedAtDesc(Integer sessionId);

    List<OutfitRecommendation> findByStyleCategoryStyleCategoryIdOrderByCreatedAtDesc(Integer styleCategoryId);

    @Query("SELECT o FROM OutfitRecommendation o WHERE o.user.userId = :userId AND " +
           "(o.occasion LIKE %:keyword% OR o.outfitName LIKE %:keyword% OR o.season LIKE %:keyword% OR o.weather LIKE %:keyword%) " +
           "ORDER BY o.createdAt DESC")
    List<OutfitRecommendation> searchByUserIdAndKeyword(@Param("userId") Integer userId, @Param("keyword") String keyword);

    @Query("SELECT o FROM OutfitRecommendation o WHERE o.user.userId = :userId AND o.rating >= :minRating ORDER BY o.rating DESC, o.createdAt DESC")
    List<OutfitRecommendation> findByUserIdAndRatingGreaterThanEqual(@Param("userId") Integer userId, @Param("minRating") Integer minRating);

    Optional<OutfitRecommendation> findByOutfitIdAndUserUserId(Integer outfitId, Integer userId);

    boolean existsByOutfitIdAndUserUserId(Integer outfitId, Integer userId);

    void deleteByOutfitIdAndUserUserId(Integer outfitId, Integer userId);
}