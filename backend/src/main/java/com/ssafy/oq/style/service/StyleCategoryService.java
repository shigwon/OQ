package com.ssafy.oq.style.service;

import com.ssafy.oq.style.dto.StyleCategoryDto;
import com.ssafy.oq.style.entity.StyleCategory;
import com.ssafy.oq.style.repository.StyleCategoryRepository;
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
public class StyleCategoryService {
    
    private final StyleCategoryRepository styleCategoryRepository;
    
    public List<StyleCategoryDto> getAllActiveStyleCategories() {
        log.info("모든 활성 스타일 카테고리 조회");
        
        List<StyleCategory> styleCategories = styleCategoryRepository.findByIsActiveTrueOrderByCategoryName();
        
        return styleCategories.stream()
                .map(StyleCategoryDto::fromEntity)
                .collect(Collectors.toList());
    }
    
    public StyleCategoryDto getStyleCategoryById(Integer styleCategoryId) {
        log.info("스타일 카테고리 조회: styleCategoryId = {}", styleCategoryId);
        
        StyleCategory styleCategory = styleCategoryRepository.findById(styleCategoryId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 스타일 카테고리입니다. ID: " + styleCategoryId));
        
        return StyleCategoryDto.fromEntity(styleCategory);
    }
    
    public StyleCategoryDto getStyleCategoryByName(String categoryName) {
        log.info("스타일 카테고리 이름으로 조회: categoryName = {}", categoryName);
        
        StyleCategory styleCategory = styleCategoryRepository.findByCategoryName(categoryName)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 스타일 카테고리입니다. Name: " + categoryName));
        
        return StyleCategoryDto.fromEntity(styleCategory);
    }
    
    @Transactional
    public void initializeStyleCategories() {
        log.info("스타일 카테고리 초기화 시작");
        
        for (StyleCategory.StyleType styleType : StyleCategory.StyleType.values()) {
            if (!styleCategoryRepository.existsByCategoryName(styleType.name())) {
                StyleCategory styleCategory = StyleCategory.builder()
                        .categoryName(styleType.name())
                        .displayName(styleType.getDisplayName())
                        .description(styleType.getDescription())
                        .isActive(true)
                        .build();
                
                styleCategoryRepository.save(styleCategory);
                log.info("스타일 카테고리 생성: {}", styleType.getDisplayName());
            }
        }
        
        log.info("스타일 카테고리 초기화 완료");
    }
    
    public boolean existsByName(String categoryName) {
        return styleCategoryRepository.existsByCategoryName(categoryName);
    }

    @Transactional
    public StyleCategoryDto createStyleCategory(String categoryName, String displayName, String description) {
        log.info("스타일 카테고리 생성: categoryName = {}, displayName = {}", categoryName, displayName);

        // 중복 체크
        if (styleCategoryRepository.existsByCategoryName(categoryName)) {
            throw new IllegalArgumentException("이미 존재하는 카테고리명입니다: " + categoryName);
        }

        StyleCategory styleCategory = StyleCategory.builder()
                .categoryName(categoryName)
                .displayName(displayName)
                .description(description)
                .isActive(true)
                .build();

        StyleCategory savedCategory = styleCategoryRepository.save(styleCategory);
        log.info("스타일 카테고리 생성 완료: styleCategoryId = {}", savedCategory.getStyleCategoryId());

        return StyleCategoryDto.fromEntity(savedCategory);
    }

    @Transactional
    public StyleCategoryDto updateStyleCategory(Integer categoryId, String categoryName,
                                              String displayName, String description, Boolean isActive) {
        log.info("스타일 카테고리 수정: categoryId = {}", categoryId);

        StyleCategory styleCategory = styleCategoryRepository.findById(categoryId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 스타일 카테고리입니다. ID: " + categoryId));

        // 카테고리명 중복 체크 (자기 자신 제외)
        if (categoryName != null && !categoryName.equals(styleCategory.getCategoryName())) {
            if (styleCategoryRepository.existsByCategoryName(categoryName)) {
                throw new IllegalArgumentException("이미 존재하는 카테고리명입니다: " + categoryName);
            }
            styleCategory.setCategoryName(categoryName);
        }

        if (displayName != null) {
            styleCategory.setDisplayName(displayName);
        }

        if (description != null) {
            styleCategory.setDescription(description);
        }

        if (isActive != null) {
            styleCategory.setIsActive(isActive);
        }

        StyleCategory updatedCategory = styleCategoryRepository.save(styleCategory);
        log.info("스타일 카테고리 수정 완료: styleCategoryId = {}", updatedCategory.getStyleCategoryId());

        return StyleCategoryDto.fromEntity(updatedCategory);
    }
}