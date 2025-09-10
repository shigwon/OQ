package com.ssafy.oq.style.service;

import com.ssafy.oq.style.dto.StylePreferenceRequestDto;
import com.ssafy.oq.style.dto.StylePreferenceResponseDto;
import com.ssafy.oq.style.dto.UserStylePreferenceDto;
import com.ssafy.oq.style.entity.StyleCategory;
import com.ssafy.oq.style.entity.UserStylePreference;
import com.ssafy.oq.style.repository.StyleCategoryRepository;
import com.ssafy.oq.style.repository.UserStylePreferenceRepository;
import com.ssafy.oq.user.entity.User;
import com.ssafy.oq.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserStylePreferenceService {
    
    private final UserStylePreferenceRepository userStylePreferenceRepository;
    private final StyleCategoryRepository styleCategoryRepository;
    private final UserRepository userRepository;
    
    public StylePreferenceResponseDto getUserStylePreferences(Integer userId) {
        log.info("사용자 스타일 선호도 조회: userId = {}", userId);
        
        User user = findUserById(userId);
        List<UserStylePreference> preferences = userStylePreferenceRepository.findByUserIdWithStyleCategory(userId);
        
        List<UserStylePreferenceDto> preferenceDtos = preferences.stream()
                .map(UserStylePreferenceDto::fromEntity)
                .collect(Collectors.toList());
        
        return StylePreferenceResponseDto.builder()
                .userId(user.getUserId())
                .nickName(user.getNickName())
                .name(user.getName())
                .stylePreferences(preferenceDtos)
                .totalPreferences(preferenceDtos.size())
                .build();
    }
    
    @Transactional
    public StylePreferenceResponseDto.StyleSurveyResponseDto updateUserStylePreferences(
            Integer userId, StylePreferenceRequestDto requestDto) {
        
        log.info("사용자 스타일 선호도 업데이트: userId = {}", userId);
        
        try {
            User user = findUserById(userId);
            
            if (requestDto.getStylePreferences() == null || requestDto.getStylePreferences().isEmpty()) {
                return StylePreferenceResponseDto.StyleSurveyResponseDto.error("최소 1개 이상의 스타일을 선택해야 합니다.");
            }
            
            if (requestDto.getStylePreferences().size() > 6) {
                return StylePreferenceResponseDto.StyleSurveyResponseDto.error("최대 6개의 스타일만 선택할 수 있습니다.");
            }
            
            userStylePreferenceRepository.deleteByUserId(userId);
            
            List<UserStylePreference> newPreferences = requestDto.getStylePreferences().stream()
                    .map(item -> {
                        StyleCategory styleCategory = findStyleCategoryById(item.getStyleCategoryId());
                        
                        return UserStylePreference.builder()
                                .user(user)
                                .styleCategory(styleCategory)
                                .build();
                    })
                    .collect(Collectors.toList());
            
            List<UserStylePreference> savedPreferences = userStylePreferenceRepository.saveAll(newPreferences);
            
            List<UserStylePreferenceDto> responseDtos = savedPreferences.stream()
                    .map(UserStylePreferenceDto::fromEntity)
                    .collect(Collectors.toList());
            
            log.info("사용자 스타일 선호도 업데이트 완료: userId = {}, 선택된 스타일 수 = {}", 
                    userId, responseDtos.size());
            
            return StylePreferenceResponseDto.StyleSurveyResponseDto.success(
                    "스타일 선호도가 성공적으로 저장되었습니다.", responseDtos);
            
        } catch (Exception e) {
            log.error("스타일 선호도 업데이트 실패: userId = {}", userId, e);
            return StylePreferenceResponseDto.StyleSurveyResponseDto.error("스타일 선호도 저장 중 오류가 발생했습니다: " + e.getMessage());
        }
    }
    
    @Transactional
    public StylePreferenceResponseDto.StyleSurveyResponseDto addStylePreference(
            Integer userId, Integer styleCategoryId) {
        
        log.info("스타일 선호도 추가: userId = {}, styleCategoryId = {}", userId, styleCategoryId);
        
        try {
            User user = findUserById(userId);
            StyleCategory styleCategory = findStyleCategoryById(styleCategoryId);
            
            if (userStylePreferenceRepository.existsByUserUserIdAndStyleCategoryStyleCategoryId(userId, styleCategoryId)) {
                return StylePreferenceResponseDto.StyleSurveyResponseDto.error("이미 선택된 스타일입니다.");
            }
            
            Long currentCount = userStylePreferenceRepository.countByUserId(userId);
            if (currentCount >= 6) {
                return StylePreferenceResponseDto.StyleSurveyResponseDto.error("최대 6개의 스타일만 선택할 수 있습니다.");
            }
            
            UserStylePreference preference = UserStylePreference.builder()
                    .user(user)
                    .styleCategory(styleCategory)
                    .build();
            
            UserStylePreference savedPreference = userStylePreferenceRepository.save(preference);
            List<UserStylePreferenceDto> allPreferences = getUserStylePreferences(userId).getStylePreferences();
            
            return StylePreferenceResponseDto.StyleSurveyResponseDto.success(
                    "스타일 선호도가 추가되었습니다.", allPreferences);
            
        } catch (Exception e) {
            log.error("스타일 선호도 추가 실패: userId = {}, styleCategoryId = {}", userId, styleCategoryId, e);
            return StylePreferenceResponseDto.StyleSurveyResponseDto.error("스타일 선호도 추가 중 오류가 발생했습니다: " + e.getMessage());
        }
    }
    
    @Transactional
    public StylePreferenceResponseDto.StyleSurveyResponseDto removeStylePreference(Integer userId, Integer styleCategoryId) {
        log.info("스타일 선호도 제거: userId = {}, styleCategoryId = {}", userId, styleCategoryId);
        
        try {
            findUserById(userId);
            
            Long currentCount = userStylePreferenceRepository.countByUserId(userId);
            if (currentCount <= 1) {
                return StylePreferenceResponseDto.StyleSurveyResponseDto.error("최소 1개의 스타일은 선택되어 있어야 합니다.");
            }
            
            UserStylePreference preference = userStylePreferenceRepository
                    .findByUserUserIdAndStyleCategoryStyleCategoryId(userId, styleCategoryId)
                    .orElseThrow(() -> new IllegalArgumentException("선택되지 않은 스타일입니다."));
            
            userStylePreferenceRepository.delete(preference);
            
            List<UserStylePreferenceDto> remainingPreferences = getUserStylePreferences(userId).getStylePreferences();
            
            return StylePreferenceResponseDto.StyleSurveyResponseDto.success(
                    "스타일 선호도가 제거되었습니다.", remainingPreferences);
            
        } catch (Exception e) {
            log.error("스타일 선호도 제거 실패: userId = {}, styleCategoryId = {}", userId, styleCategoryId, e);
            return StylePreferenceResponseDto.StyleSurveyResponseDto.error("스타일 선호도 제거 중 오류가 발생했습니다: " + e.getMessage());
        }
    }
    
    @Transactional
    public StylePreferenceResponseDto.StyleSurveyResponseDto clearUserStylePreferences(Integer userId) {
        log.info("사용자 스타일 선호도 초기화 시도: userId = {}", userId);
        
        try {
            findUserById(userId);
            
            return StylePreferenceResponseDto.StyleSurveyResponseDto.error(
                    "스타일 선호도를 모두 초기화할 수 없습니다. 최소 1개 이상의 스타일을 선택해야 합니다.");
            
        } catch (Exception e) {
            log.error("스타일 선호도 초기화 실패: userId = {}", userId, e);
            return StylePreferenceResponseDto.StyleSurveyResponseDto.error("스타일 선호도 초기화 중 오류가 발생했습니다: " + e.getMessage());
        }
    }
    
    public boolean hasStylePreferences(Integer userId) {
        Long count = userStylePreferenceRepository.countByUserId(userId);
        return count > 0;
    }
    
    
    private User findUserById(Integer userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자입니다. ID: " + userId));
    }
    
    private StyleCategory findStyleCategoryById(Integer styleCategoryId) {
        return styleCategoryRepository.findById(styleCategoryId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 스타일 카테고리입니다. ID: " + styleCategoryId));
    }
}