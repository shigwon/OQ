package com.ssafy.oq.style.service;

import com.ssafy.oq.image.service.ImageUploadService;
import com.ssafy.oq.style.dto.StyleImageDto;
import com.ssafy.oq.style.entity.StyleCategory;
import com.ssafy.oq.style.entity.StyleImage;
import com.ssafy.oq.style.repository.StyleCategoryRepository;
import com.ssafy.oq.style.repository.StyleImageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StyleImageService {
    
    private final StyleImageRepository styleImageRepository;
    private final StyleCategoryRepository styleCategoryRepository;
    private final ImageUploadService imageUploadService;
    
    public List<StyleImageDto> getStyleImagesByCategoryId(Integer styleCategoryId) {
        log.info("스타일 카테고리 이미지 조회: styleCategoryId = {}", styleCategoryId);

        List<StyleImage> styleImages = styleImageRepository
                .findByStyleCategoryStyleCategoryIdAndIsActiveTrueOrderByDisplayOrder(styleCategoryId);

        return styleImages.stream()
                .map(styleImage -> {
                    StyleImageDto dto = StyleImageDto.fromEntity(styleImage);
                    // S3 이미지에 대해서는 presigned URL 생성
                    if (dto.getImageUrl().contains("amazonaws.com")) {
                        String presignedUrl = imageUploadService.createPublicAccessibleUrl(dto.getImageUrl());
                        dto.setImageUrl(presignedUrl);
                    }
                    return dto;
                })
                .collect(Collectors.toList());
    }
    
    public List<StyleImageDto> getStyleImagesByCategoryName(String categoryName) {
        log.info("스타일 카테고리 이름으로 이미지 조회: categoryName = {}", categoryName);

        List<StyleImage> styleImages = styleImageRepository.findByCategoryNameAndActive(categoryName);

        return styleImages.stream()
                .map(styleImage -> {
                    StyleImageDto dto = StyleImageDto.fromEntity(styleImage);
                    // S3 이미지에 대해서는 presigned URL 생성
                    if (dto.getImageUrl().contains("amazonaws.com")) {
                        String presignedUrl = imageUploadService.createPublicAccessibleUrl(dto.getImageUrl());
                        dto.setImageUrl(presignedUrl);
                    }
                    return dto;
                })
                .collect(Collectors.toList());
    }
    
    public List<StyleImageDto> getAllActiveStyleImages() {
        log.info("모든 활성 스타일 이미지 조회");

        List<StyleImage> styleImages = styleImageRepository.findAllActiveWithCategory();

        return styleImages.stream()
                .map(styleImage -> {
                    StyleImageDto dto = StyleImageDto.fromEntity(styleImage);
                    // S3 이미지에 대해서는 presigned URL 생성
                    if (dto.getImageUrl().contains("amazonaws.com")) {
                        String presignedUrl = imageUploadService.createPublicAccessibleUrl(dto.getImageUrl());
                        dto.setImageUrl(presignedUrl);
                    }
                    return dto;
                })
                .collect(Collectors.toList());
    }
    
    @Transactional
    public StyleImageDto uploadStyleImage(Integer styleCategoryId, MultipartFile file, 
                                         String imageName, String description, Integer displayOrder) {
        log.info("스타일 이미지 업로드: styleCategoryId = {}, imageName = {}", styleCategoryId, imageName);
        
        StyleCategory styleCategory = styleCategoryRepository.findById(styleCategoryId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 스타일 카테고리입니다. ID: " + styleCategoryId));
        
        String imageUrl = imageUploadService.uploadImage(file, 0, ImageUploadService.ImageType.COMMUNITY);
        
        if (styleImageRepository.existsByImageUrl(imageUrl)) {
            throw new IllegalArgumentException("이미 등록된 이미지 URL입니다.");
        }
        
        StyleImage styleImage = StyleImage.builder()
                .styleCategory(styleCategory)
                .imageUrl(imageUrl)
                .imageName(imageName != null ? imageName : file.getOriginalFilename())
                .description(description)
                .displayOrder(displayOrder != null ? displayOrder : 0)
                .isActive(true)
                .build();
        
        StyleImage savedImage = styleImageRepository.save(styleImage);
        log.info("스타일 이미지 저장 완료: styleImageId = {}", savedImage.getStyleImageId());
        
        return StyleImageDto.fromEntity(savedImage);
    }
    
    @Transactional
    public StyleImageDto addStyleImageByUrl(Integer styleCategoryId, String imageUrl, 
                                           String imageName, String description, Integer displayOrder) {
        log.info("스타일 이미지 URL 추가: styleCategoryId = {}, imageUrl = {}", styleCategoryId, imageUrl);
        
        StyleCategory styleCategory = styleCategoryRepository.findById(styleCategoryId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 스타일 카테고리입니다. ID: " + styleCategoryId));
        
        if (styleImageRepository.existsByImageUrl(imageUrl)) {
            throw new IllegalArgumentException("이미 등록된 이미지 URL입니다.");
        }
        
        StyleImage styleImage = StyleImage.builder()
                .styleCategory(styleCategory)
                .imageUrl(imageUrl)
                .imageName(imageName != null ? imageName : "Style Image")
                .description(description)
                .displayOrder(displayOrder != null ? displayOrder : 0)
                .isActive(true)
                .build();
        
        StyleImage savedImage = styleImageRepository.save(styleImage);
        log.info("스타일 이미지 URL 저장 완료: styleImageId = {}", savedImage.getStyleImageId());
        
        return StyleImageDto.fromEntity(savedImage);
    }
    
    @Transactional
    public void deleteStyleImage(Integer styleImageId) {
        log.info("스타일 이미지 삭제: styleImageId = {}", styleImageId);
        
        StyleImage styleImage = styleImageRepository.findById(styleImageId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 스타일 이미지입니다. ID: " + styleImageId));
        
        styleImage.setIsActive(false);
        styleImageRepository.save(styleImage);
        
        log.info("스타일 이미지 비활성화 완료: styleImageId = {}", styleImageId);
    }
    
    @Transactional
    public void initializeDefaultStyleImages() {
        log.info("기본 스타일 이미지 초기화 시작");
        
        for (StyleCategory.StyleType styleType : StyleCategory.StyleType.values()) {
            StyleCategory category = styleCategoryRepository.findByCategoryName(styleType.name())
                    .orElse(null);
            
            if (category != null) {
                List<StyleImage> existingImages = styleImageRepository
                        .findByStyleCategoryStyleCategoryIdAndIsActiveTrueOrderByDisplayOrder(category.getStyleCategoryId());
                
                if (existingImages.isEmpty()) {
                    String defaultImageUrl = getDefaultImageUrlForStyle(styleType);
                    
                    StyleImage defaultImage = StyleImage.builder()
                            .styleCategory(category)
                            .imageUrl(defaultImageUrl)
                            .imageName(styleType.getDisplayName() + " 기본 이미지")
                            .description(styleType.getDescription() + " 대표 이미지")
                            .displayOrder(0)
                            .isActive(true)
                            .build();
                    
                    styleImageRepository.save(defaultImage);
                    log.info("기본 스타일 이미지 생성: {}", styleType.getDisplayName());
                }
            }
        }
        
        log.info("기본 스타일 이미지 초기화 완료");
    }
    
    private String getDefaultImageUrlForStyle(StyleCategory.StyleType styleType) {
        // 플레이스홀더 이미지 서비스 사용 (실제 이미지 대신 임시로 사용)
        String placeholderBase = "https://via.placeholder.com/400x400/";

        switch (styleType) {
            case CASUAL:
                return placeholderBase + "87CEEB/FFFFFF?text=Casual+Style";
            case STREET:
                return placeholderBase + "FF6347/FFFFFF?text=Street+Style";
            case OUTDOOR:
                return placeholderBase + "32CD32/FFFFFF?text=Outdoor+Style";
            case FORMAL:
                return placeholderBase + "2F4F4F/FFFFFF?text=Formal+Style";
            case SPORTY:
                return placeholderBase + "FF4500/FFFFFF?text=Sporty+Style";
            case MODERN:
                return placeholderBase + "708090/FFFFFF?text=Modern+Style";
            default:
                return placeholderBase + "A9A9A9/FFFFFF?text=Default+Style";
        }
    }
}