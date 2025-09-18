package com.ssafy.oq.outfit.service;

import com.ssafy.oq.outfit.dto.OutfitRecommendationRequestDto;
import com.ssafy.oq.outfit.dto.OutfitRecommendationResponseDto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface OutfitRecommendationService {

    OutfitRecommendationResponseDto createOutfitRecommendation(Integer userId, OutfitRecommendationRequestDto requestDto);

    OutfitRecommendationResponseDto getOutfitRecommendationById(Integer userId, Integer outfitId);

    List<OutfitRecommendationResponseDto> getOutfitRecommendationsByUserId(Integer userId);

    List<OutfitRecommendationResponseDto> getSavedOutfitRecommendationsByUserId(Integer userId);

    List<OutfitRecommendationResponseDto> getOutfitRecommendationsBySessionId(Integer sessionId);

    List<OutfitRecommendationResponseDto> getOutfitRecommendationsByStyleCategoryId(Integer styleCategoryId);

    List<OutfitRecommendationResponseDto> searchOutfitRecommendations(Integer userId, String keyword);

    List<OutfitRecommendationResponseDto> getOutfitRecommendationsByRating(Integer userId, Integer minRating);

    OutfitRecommendationResponseDto updateOutfitRecommendation(Integer userId, Integer outfitId, OutfitRecommendationRequestDto requestDto);

    OutfitRecommendationResponseDto toggleSaveStatus(Integer userId, Integer outfitId);

    void deleteOutfitRecommendation(Integer userId, Integer outfitId);

    boolean existsByUserIdAndOutfitId(Integer userId, Integer outfitId);
}