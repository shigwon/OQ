package com.ssafy.oq.chat.repository;

import com.ssafy.oq.chat.entity.ChatMessage;
import com.ssafy.oq.chat.entity.ClothingRecommendation;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClothingRecommendationRepository extends JpaRepository<ClothingRecommendation, Integer> {
    List<ClothingRecommendation> findAllByChatMessage(ChatMessage chatMessage);
    Optional<ClothingRecommendation> findByChatMessageAndSetNumber(ChatMessage chatMessage, Integer setNumber);
}