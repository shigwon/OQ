package com.ssafy.oq.ai.service;

import com.ssafy.oq.outfit.entity.OutfitRecommendation;
import com.ssafy.oq.outfit.repository.OutfitRecommendationRepository;
import com.ssafy.oq.user.entity.User;
import com.ssafy.oq.user.repository.UserRepository;
import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.chat.repository.ChatSessionRepository;
import com.ssafy.oq.style.entity.StyleCategory;
import com.ssafy.oq.style.repository.StyleCategoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class ClothingSelectionService {

    private final OutfitRecommendationRepository outfitRecommendationRepository;
    private final UserRepository userRepository;
    private final ChatSessionRepository chatSessionRepository;
    private final StyleCategoryRepository styleCategoryRepository;
    private final ImageStorageService imageStorageService;

    @Transactional
    public Map<String, Object> saveSelectedClothing(Map<String, Object> selectionData) {
        try {
            String sessionIdStr = (String) selectionData.get("session_id");
            Integer sessionId = Integer.valueOf(sessionIdStr);
            Integer userId = Integer.valueOf(selectionData.get("user_id").toString());
            Integer selectedImageIndex = (Integer) selectionData.get("selected_image_index");

            // Redis에서 데이터 조회
            Map<String, Object> imageData = imageStorageService.getImageData(sessionIdStr);
            if (imageData == null) {
                throw new RuntimeException("세션 데이터를 찾을 수 없습니다: " + sessionIdStr);
            }

            List<String> imagePaths = (List<String>) imageData.get("image_paths");
            Map<String, Object> recommendationData = (Map<String, Object>) imageData.get("recommendation_data");

            // 선택된 이미지 경로
            String selectedImagePath = imagePaths.get(selectedImageIndex);

            // 엔티티 조회
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다: " + userId));

            ChatSession chatSession = chatSessionRepository.findById(sessionId)
                    .orElseThrow(() -> new RuntimeException("채팅 세션을 찾을 수 없습니다: " + sessionId));

            // 기본 스타일 카테고리 조회 (첫 번째 카테고리 사용)
            StyleCategory styleCategory = styleCategoryRepository.findAll().stream()
                    .findFirst()
                    .orElseThrow(() -> new RuntimeException("스타일 카테고리를 찾을 수 없습니다"));

            // OutfitRecommendation으로 저장
            OutfitRecommendation outfitRecommendation = OutfitRecommendation.builder()
                    .outfitName("AI 추천 코디 #" + selectedImageIndex)
                    .occasion("일상")
                    .season("사계절")
                    .weather("보통")
                    .rating(5)
                    .isSaved(true)
                    .user(user)
                    .chatSession(chatSession)
                    .styleCategory(styleCategory)
                    .build();

            OutfitRecommendation saved = outfitRecommendationRepository.save(outfitRecommendation);

            // Redis에서 데이터 삭제 (더 이상 필요 없음)
            imageStorageService.deleteImageData(sessionIdStr);

            log.info("코디 추천 저장 완료: userId={}, sessionId={}, outfitId={}",
                    userId, sessionId, saved.getOutfitId());

            Map<String, Object> result = new HashMap<>();
            result.put("success", true);
            result.put("outfit_id", saved.getOutfitId());
            result.put("selected_image_path", selectedImagePath);
            result.put("message", "선택이 저장되었습니다");

            return result;

        } catch (Exception e) {
            log.error("코디 추천 저장 실패", e);
            throw new RuntimeException("선택 저장 실패: " + e.getMessage(), e);
        }
    }

    public Map<String, Object> getClothingHistory(Integer userId) {
        try {
            List<OutfitRecommendation> outfitRecommendations = outfitRecommendationRepository.findByUserUserIdOrderByCreatedAtDesc(userId);

            List<Map<String, Object>> historyList = new ArrayList<>();
            for (OutfitRecommendation outfit : outfitRecommendations) {
                Map<String, Object> item = new HashMap<>();
                item.put("outfit_id", outfit.getOutfitId());
                item.put("outfit_name", outfit.getOutfitName());
                item.put("session_id", outfit.getChatSession().getChatSessionId());
                item.put("occasion", outfit.getOccasion());
                item.put("season", outfit.getSeason());
                item.put("weather", outfit.getWeather());
                item.put("rating", outfit.getRating());
                item.put("is_saved", outfit.getIsSaved());
                item.put("created_at", outfit.getCreatedAt());
                historyList.add(item);
            }

            Map<String, Object> result = new HashMap<>();
            result.put("success", true);
            result.put("history", historyList);
            result.put("count", historyList.size());

            return result;

        } catch (Exception e) {
            log.error("히스토리 조회 실패", e);
            throw new RuntimeException("히스토리 조회 실패: " + e.getMessage(), e);
        }
    }

    private String convertToJson(Map<String, Object> data) {
        try {
            // 간단한 JSON 변환 (실제로는 ObjectMapper 사용 권장)
            return data.toString();
        } catch (Exception e) {
            log.error("JSON 변환 실패", e);
            return "{}";
        }
    }
}