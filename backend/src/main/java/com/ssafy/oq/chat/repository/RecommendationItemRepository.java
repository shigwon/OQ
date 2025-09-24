package com.ssafy.oq.chat.repository;

import com.ssafy.oq.chat.entity.RecommendationItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RecommendationItemRepository extends JpaRepository<RecommendationItem, Integer> {
}