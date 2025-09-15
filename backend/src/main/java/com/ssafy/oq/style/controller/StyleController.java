package com.ssafy.oq.style.controller;

import com.ssafy.oq.style.dto.*;
import com.ssafy.oq.style.service.StyleCategoryService;
import com.ssafy.oq.style.service.StyleImageService;
import com.ssafy.oq.style.service.UserStylePreferenceService;
import com.ssafy.oq.user.entity.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/styles")
@RequiredArgsConstructor
@Tag(name = "Style", description = "스타일 선호도 관리 API")
public class StyleController {
    
    private final StyleCategoryService styleCategoryService;
    private final StyleImageService styleImageService;
    private final UserStylePreferenceService userStylePreferenceService;
    
    @GetMapping("/categories")
    @Operation(summary = "스타일 카테고리 목록 조회", description = "모든 활성 스타일 카테고리를 조회합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "조회 성공")
    })
    public ResponseEntity<List<StyleCategoryDto>> getStyleCategories() {
        log.info("스타일 카테고리 목록 조회 요청");
        List<StyleCategoryDto> categories = styleCategoryService.getAllActiveStyleCategories();
        return ResponseEntity.ok(categories);
    }
    
    @GetMapping("/categories/{categoryId}")
    @Operation(summary = "스타일 카테고리 상세 조회", description = "특정 스타일 카테고리의 상세 정보를 조회합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "404", description = "스타일 카테고리를 찾을 수 없음")
    })
    public ResponseEntity<StyleCategoryDto> getStyleCategory(
            @Parameter(description = "스타일 카테고리 ID") @PathVariable Integer categoryId) {
        log.info("스타일 카테고리 상세 조회: categoryId = {}", categoryId);
        StyleCategoryDto category = styleCategoryService.getStyleCategoryById(categoryId);
        return ResponseEntity.ok(category);
    }
    
    @GetMapping("/preferences/me")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "내 스타일 선호도 조회", description = "현재 로그인한 사용자의 스타일 선호도를 조회합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자")
    })
    public ResponseEntity<StylePreferenceResponseDto> getMyStylePreferences(@AuthenticationPrincipal User user) {
        log.info("내 스타일 선호도 조회: userId = {}", user.getUserId());
        StylePreferenceResponseDto preferences = userStylePreferenceService.getUserStylePreferences(user.getUserId());
        return ResponseEntity.ok(preferences);
    }
    
    @GetMapping("/preferences/{userId}")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "사용자 스타일 선호도 조회", description = "특정 사용자의 스타일 선호도를 조회합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자"),
            @ApiResponse(responseCode = "404", description = "사용자를 찾을 수 없음")
    })
    public ResponseEntity<StylePreferenceResponseDto> getUserStylePreferences(
            @Parameter(description = "사용자 ID") @PathVariable Integer userId) {
        log.info("사용자 스타일 선호도 조회: userId = {}", userId);
        StylePreferenceResponseDto preferences = userStylePreferenceService.getUserStylePreferences(userId);
        return ResponseEntity.ok(preferences);
    }
    
    @PostMapping("/preferences/survey")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "스타일 선호도 설정", description = "스타일 선호도 조사 결과를 저장합니다. 기존 선호도는 모두 삭제되고 새로 설정됩니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "설정 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자")
    })
    public ResponseEntity<StylePreferenceResponseDto.StyleSurveyResponseDto> updateStylePreferences(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody StylePreferenceRequestDto requestDto) {
        
        log.info("스타일 선호도 설정 요청: userId = {}, 선택된 스타일 수 = {}", 
                user.getUserId(), requestDto.getStylePreferences().size());
        
        StylePreferenceResponseDto.StyleSurveyResponseDto response = 
                userStylePreferenceService.updateUserStylePreferences(user.getUserId(), requestDto);
        
        if (response.getIsCompleted()) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.badRequest().body(response);
        }
    }
    
    @PostMapping("/preferences/add")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "스타일 선호도 추가", description = "새로운 스타일 선호도를 추가합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "추가 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 또는 이미 선택된 스타일"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자")
    })
    public ResponseEntity<StylePreferenceResponseDto.StyleSurveyResponseDto> addStylePreference(
            @AuthenticationPrincipal User user,
            @Parameter(description = "스타일 카테고리 ID", required = true) @RequestParam Integer styleCategoryId) {
        
        log.info("스타일 선호도 추가: userId = {}, styleCategoryId = {}", user.getUserId(), styleCategoryId);
        
        StylePreferenceResponseDto.StyleSurveyResponseDto response = 
                userStylePreferenceService.addStylePreference(user.getUserId(), styleCategoryId);
        
        if (response.getIsCompleted()) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.badRequest().body(response);
        }
    }
    
    @DeleteMapping("/preferences/{styleCategoryId}")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "스타일 선호도 제거", description = "특정 스타일 선호도를 제거합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "제거 성공"),
            @ApiResponse(responseCode = "400", description = "선택되지 않은 스타일"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자")
    })
    public ResponseEntity<StylePreferenceResponseDto.StyleSurveyResponseDto> removeStylePreference(
            @AuthenticationPrincipal User user,
            @Parameter(description = "스타일 카테고리 ID") @PathVariable Integer styleCategoryId) {
        
        log.info("스타일 선호도 제거: userId = {}, styleCategoryId = {}", user.getUserId(), styleCategoryId);
        
        StylePreferenceResponseDto.StyleSurveyResponseDto response = 
                userStylePreferenceService.removeStylePreference(user.getUserId(), styleCategoryId);
        
        if (response.getIsCompleted()) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.badRequest().body(response);
        }
    }
    
    @DeleteMapping("/preferences/clear")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "모든 스타일 선호도 초기화", description = "사용자의 모든 스타일 선호도를 삭제합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "초기화 성공"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자")
    })
    public ResponseEntity<StylePreferenceResponseDto.StyleSurveyResponseDto> clearStylePreferences(@AuthenticationPrincipal User user) {
        log.info("스타일 선호도 초기화: userId = {}", user.getUserId());
        
        StylePreferenceResponseDto.StyleSurveyResponseDto response = 
                userStylePreferenceService.clearUserStylePreferences(user.getUserId());
        
        return ResponseEntity.ok(response);
    }
    
    
    @PutMapping("/preferences")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "스타일 선호도 업데이트", description = "사용자의 스타일 선호도를 업데이트합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "업데이트 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자")
    })
    public ResponseEntity<StylePreferenceResponseDto.StyleSurveyResponseDto> putStylePreferences(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody StylePreferenceRequestDto request) {

        log.info("스타일 선호도 업데이트: userId = {}, preferences = {}", user.getUserId(), request.getStylePreferences().size());

        StylePreferenceResponseDto.StyleSurveyResponseDto response =
                userStylePreferenceService.updateUserStylePreferences(user.getUserId(), request);

        if (response.getIsCompleted()) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.badRequest().body(response);
        }
    }

    @GetMapping("/preferences/me/status")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "스타일 선호도 설정 상태 확인", description = "현재 사용자가 스타일 선호도를 설정했는지 확인합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "확인 성공"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자")
    })
    public ResponseEntity<Boolean> hasStylePreferences(@AuthenticationPrincipal User user) {
        log.info("스타일 선호도 설정 상태 확인: userId = {}", user.getUserId());
        boolean hasPreferences = userStylePreferenceService.hasStylePreferences(user.getUserId());
        return ResponseEntity.ok(hasPreferences);
    }
    
    @GetMapping("/categories/{categoryId}/images")
    @Operation(summary = "스타일 카테고리별 이미지 조회", description = "특정 스타일 카테고리의 이미지 목록을 조회합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "404", description = "스타일 카테고리를 찾을 수 없음")
    })
    public ResponseEntity<List<StyleImageDto>> getStyleImagesByCategory(
            @Parameter(description = "스타일 카테고리 ID") @PathVariable Integer categoryId) {
        log.info("스타일 카테고리 이미지 조회: categoryId = {}", categoryId);
        List<StyleImageDto> images = styleImageService.getStyleImagesByCategoryId(categoryId);
        return ResponseEntity.ok(images);
    }
    
    @GetMapping("/images")
    @Operation(summary = "모든 스타일 이미지 조회", description = "모든 활성 스타일 이미지를 카테고리별로 조회합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "조회 성공")
    })
    public ResponseEntity<List<StyleImageDto>> getAllStyleImages() {
        log.info("모든 스타일 이미지 조회");
        List<StyleImageDto> images = styleImageService.getAllActiveStyleImages();
        return ResponseEntity.ok(images);
    }
    
    @PostMapping("/categories/{categoryId}/images/url")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "스타일 이미지 URL 추가", description = "스타일 카테고리에 이미지 URL을 추가합니다. (관리자 기능)")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "추가 성공"),
            @ApiResponse(responseCode = "400", description = "중복된 이미지 URL"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자"),
            @ApiResponse(responseCode = "404", description = "스타일 카테고리를 찾을 수 없음")
    })
    public ResponseEntity<StyleImageDto> addStyleImageByUrl(
            @Parameter(description = "스타일 카테고리 ID") @PathVariable Integer categoryId,
            @Parameter(description = "이미지 URL", required = true) @RequestParam String imageUrl,
            @Parameter(description = "이미지 이름") @RequestParam(required = false) String imageName,
            @Parameter(description = "이미지 설명") @RequestParam(required = false) String description,
            @Parameter(description = "표시 순서") @RequestParam(required = false) Integer displayOrder) {
        
        log.info("스타일 이미지 URL 추가: categoryId = {}, imageUrl = {}", categoryId, imageUrl);
        
        StyleImageDto styleImage = styleImageService.addStyleImageByUrl(
                categoryId, imageUrl, imageName, description, displayOrder);
        
        return ResponseEntity.ok(styleImage);
    }
    
    @DeleteMapping("/images/{imageId}")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "스타일 이미지 삭제", description = "스타일 이미지를 비활성화합니다. (관리자 기능)")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "삭제 성공"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자"),
            @ApiResponse(responseCode = "404", description = "스타일 이미지를 찾을 수 없음")
    })
    public ResponseEntity<Void> deleteStyleImage(
            @Parameter(description = "스타일 이미지 ID") @PathVariable Integer imageId) {
        
        log.info("스타일 이미지 삭제: imageId = {}", imageId);
        styleImageService.deleteStyleImage(imageId);
        return ResponseEntity.noContent().build();
    }
}