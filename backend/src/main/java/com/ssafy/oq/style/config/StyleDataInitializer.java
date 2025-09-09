package com.ssafy.oq.style.config;

import com.ssafy.oq.style.service.StyleCategoryService;
import com.ssafy.oq.style.service.StyleImageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class StyleDataInitializer implements CommandLineRunner {
    
    private final StyleCategoryService styleCategoryService;
    private final StyleImageService styleImageService;
    
    @Override
    public void run(String... args) throws Exception {
        log.info("=== 스타일 시스템 초기 데이터 설정 시작 ===");
        
        try {
            // 스타일 카테고리 초기화
            styleCategoryService.initializeStyleCategories();
            log.info("스타일 카테고리 초기화 완료");
            
            // 스타일 기본 이미지 초기화
            styleImageService.initializeDefaultStyleImages();
            log.info("스타일 기본 이미지 초기화 완료");
            
            log.info("=== 스타일 시스템 초기 데이터 설정 완료 ===");
        } catch (Exception e) {
            log.error("스타일 시스템 초기 데이터 설정 실패", e);
        }
    }
}