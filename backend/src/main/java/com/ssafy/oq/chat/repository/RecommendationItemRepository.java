package com.ssafy.oq.chat.repository;

import com.ssafy.oq.chat.entity.ClothingRecommendation;
import com.ssafy.oq.chat.entity.RecommendationItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RecommendationItemRepository extends JpaRepository<RecommendationItem, Integer> {
    List<RecommendationItem> findByClothingRecommendation(ClothingRecommendation clothingRecommendation);
}