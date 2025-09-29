package com.ssafy.oq.outfit.service;

import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.chat.repository.ChatSessionRepository;
import com.ssafy.oq.outfit.dto.OutfitRecommendationRequestDto;
import com.ssafy.oq.outfit.dto.OutfitRecommendationResponseDto;
import com.ssafy.oq.outfit.dto.OutfitItemResponseDto;
import com.ssafy.oq.outfit.entity.OutfitRecommendation;
import com.ssafy.oq.outfit.repository.OutfitRecommendationRepository;
import com.ssafy.oq.style.entity.StyleCategory;
import com.ssafy.oq.style.repository.StyleCategoryRepository;
import com.ssafy.oq.user.entity.User;
import com.ssafy.oq.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OutfitRecommendationServiceImpl implements OutfitRecommendationService {

    private final OutfitRecommendationRepository outfitRecommendationRepository;
    private final UserRepository userRepository;
    private final ChatSessionRepository chatSessionRepository;
    private final StyleCategoryRepository styleCategoryRepository;
    private final OutfitItemService outfitItemService;

    @Override
    @Transactional
    public OutfitRecommendationResponseDto createOutfitRecommendation(Integer userId, OutfitRecommendationRequestDto requestDto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다: " + userId));

        ChatSession chatSession = chatSessionRepository.findById(requestDto.getSessionId())
                .orElseThrow(() -> new RuntimeException("채팅 세션을 찾을 수 없습니다: " + requestDto.getSessionId()));

        StyleCategory styleCategory = styleCategoryRepository.findById(requestDto.getStyleCategoryId())
                .orElseThrow(() -> new RuntimeException("스타일 카테고리를 찾을 수 없습니다: " + requestDto.getStyleCategoryId()));

        OutfitRecommendation outfitRecommendation = OutfitRecommendation.builder()
                .outfitName(requestDto.getOutfitName())
                .occasion(requestDto.getOccasion())
                .season(requestDto.getSeason())
                .weather(requestDto.getWeather())
                .rating(requestDto.getRating())
                .isSaved(requestDto.getIsSaved() != null ? requestDto.getIsSaved() : false)
                .user(user)
                .chatSession(chatSession)
                .styleCategory(styleCategory)
                .build();

        OutfitRecommendation savedOutfit = outfitRecommendationRepository.save(outfitRecommendation);
        return convertToResponseDto(savedOutfit);
    }

    @Override
    public OutfitRecommendationResponseDto getOutfitRecommendationById(Integer userId, Integer outfitId) {
        OutfitRecommendation outfit = outfitRecommendationRepository.findByOutfitIdAndUserUserId(outfitId, userId)
                .orElseThrow(() -> new RuntimeException("코디 추천을 찾을 수 없습니다: " + outfitId));

        return convertToResponseDto(outfit);
    }

    @Override
    public List<OutfitRecommendationResponseDto> getOutfitRecommendationsByUserId(Integer userId) {
        List<OutfitRecommendation> outfits = outfitRecommendationRepository.findByUserUserIdOrderByCreatedAtDesc(userId);
        return outfits.stream()
                .map(this::convertToResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<OutfitRecommendationResponseDto> getSavedOutfitRecommendationsByUserId(Integer userId) {
        List<OutfitRecommendation> outfits = outfitRecommendationRepository.findByUserUserIdAndIsSavedTrueOrderByCreatedAtDesc(userId);
        return outfits.stream()
                .map(this::convertToResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<OutfitRecommendationResponseDto> getOutfitRecommendationsBySessionId(Integer sessionId) {
        List<OutfitRecommendation> outfits = outfitRecommendationRepository.findByChatSessionChatSessionIdOrderByCreatedAtDesc(sessionId);
        return outfits.stream()
                .map(this::convertToResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<OutfitRecommendationResponseDto> getOutfitRecommendationsByStyleCategoryId(Integer styleCategoryId) {
        List<OutfitRecommendation> outfits = outfitRecommendationRepository.findByStyleCategoryStyleCategoryIdOrderByCreatedAtDesc(styleCategoryId);
        return outfits.stream()
                .map(this::convertToResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<OutfitRecommendationResponseDto> searchOutfitRecommendations(Integer userId, String keyword) {
        List<OutfitRecommendation> outfits = outfitRecommendationRepository.searchByUserIdAndKeyword(userId, keyword);
        return outfits.stream()
                .map(this::convertToResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<OutfitRecommendationResponseDto> getOutfitRecommendationsByRating(Integer userId, Integer minRating) {
        List<OutfitRecommendation> outfits = outfitRecommendationRepository.findByUserIdAndRatingGreaterThanEqual(userId, minRating);
        return outfits.stream()
                .map(this::convertToResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public OutfitRecommendationResponseDto updateOutfitRecommendation(Integer userId, Integer outfitId, OutfitRecommendationRequestDto requestDto) {
        OutfitRecommendation outfit = outfitRecommendationRepository.findByOutfitIdAndUserUserId(outfitId, userId)
                .orElseThrow(() -> new RuntimeException("코디 추천을 찾을 수 없습니다: " + outfitId));

        if (requestDto.getOutfitName() != null) {
            outfit.setOutfitName(requestDto.getOutfitName());
        }
        if (requestDto.getOccasion() != null) {
            outfit.setOccasion(requestDto.getOccasion());
        }
        if (requestDto.getSeason() != null) {
            outfit.setSeason(requestDto.getSeason());
        }
        if (requestDto.getWeather() != null) {
            outfit.setWeather(requestDto.getWeather());
        }
        if (requestDto.getRating() != null) {
            outfit.setRating(requestDto.getRating());
        }
        if (requestDto.getIsSaved() != null) {
            outfit.setIsSaved(requestDto.getIsSaved());
        }

        if (requestDto.getStyleCategoryId() != null && !requestDto.getStyleCategoryId().equals(outfit.getStyleCategory().getStyleCategoryId())) {
            StyleCategory styleCategory = styleCategoryRepository.findById(requestDto.getStyleCategoryId())
                    .orElseThrow(() -> new RuntimeException("스타일 카테고리를 찾을 수 없습니다: " + requestDto.getStyleCategoryId()));
            outfit.setStyleCategory(styleCategory);
        }

        OutfitRecommendation updatedOutfit = outfitRecommendationRepository.save(outfit);
        return convertToResponseDto(updatedOutfit);
    }

    @Override
    @Transactional
    public OutfitRecommendationResponseDto toggleSaveStatus(Integer userId, Integer outfitId) {
        OutfitRecommendation outfit = outfitRecommendationRepository.findByOutfitIdAndUserUserId(outfitId, userId)
                .orElseThrow(() -> new RuntimeException("코디 추천을 찾을 수 없습니다: " + outfitId));

        outfit.setIsSaved(!outfit.getIsSaved());
        OutfitRecommendation updatedOutfit = outfitRecommendationRepository.save(outfit);
        return convertToResponseDto(updatedOutfit);
    }

    @Override
    @Transactional
    public void deleteOutfitRecommendation(Integer userId, Integer outfitId) {
        if (!outfitRecommendationRepository.existsByOutfitIdAndUserUserId(outfitId, userId)) {
            throw new RuntimeException("코디 추천을 찾을 수 없습니다: " + outfitId);
        }
        outfitRecommendationRepository.deleteByOutfitIdAndUserUserId(outfitId, userId);
    }

    @Override
    public boolean existsByUserIdAndOutfitId(Integer userId, Integer outfitId) {
        return outfitRecommendationRepository.existsByOutfitIdAndUserUserId(outfitId, userId);
    }

    private OutfitRecommendationResponseDto convertToResponseDto(OutfitRecommendation outfit) {
        List<OutfitItemResponseDto> outfitItems = outfitItemService.getOutfitItemsByOutfitId(outfit.getOutfitId());

        return OutfitRecommendationResponseDto.builder()
                .outfitId(outfit.getOutfitId())
                .outfitName(outfit.getOutfitName())
                .occasion(outfit.getOccasion())
                .season(outfit.getSeason())
                .weather(outfit.getWeather())
                .rating(outfit.getRating())
                .isSaved(outfit.getIsSaved())
                .createdAt(outfit.getCreatedAt())
                .userId(outfit.getUser().getUserId())
                .userNickName(outfit.getUser().getNickName())
                .sessionId(outfit.getChatSession().getChatSessionId())
                .sessionTitle(outfit.getChatSession().getSessionTitle())
                .styleCategoryId(outfit.getStyleCategory().getStyleCategoryId())
                .styleCategoryName(outfit.getStyleCategory().getCategoryName())
                .outfitItems(outfitItems)
                .build();
    }
}