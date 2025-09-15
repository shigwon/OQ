package com.ssafy.oq.style.controller;

import com.ssafy.oq.style.dto.*;
import com.ssafy.oq.style.service.StyleCategoryService;
import com.ssafy.oq.style.service.StyleImageService;
import com.ssafy.oq.style.service.UserStylePreferenceService;
import com.ssafy.oq.user.entity.User;
import com.ssafy.oq.image.service.ImageUploadService;
import org.springframework.web.multipart.MultipartFile;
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
import org.springframework.http.MediaType;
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
    private final ImageUploadService imageUploadService;
    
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
            @ApiResponse(responseCode = "403", description = "관리자 권한 필요"),
            @ApiResponse(responseCode = "404", description = "스타일 카테고리를 찾을 수 없음")
    })
    public ResponseEntity<StyleImageDto> addStyleImageByUrl(
            @AuthenticationPrincipal User user,
            @Parameter(description = "스타일 카테고리 ID") @PathVariable Integer categoryId,
            @Parameter(description = "이미지 URL", required = true) @RequestParam String imageUrl,
            @Parameter(description = "이미지 이름") @RequestParam(required = false) String imageName,
            @Parameter(description = "이미지 설명") @RequestParam(required = false) String description,
            @Parameter(description = "표시 순서") @RequestParam(required = false) Integer displayOrder) {

        // 관리자 권한 체크
        if (user.getRole() != User.UserRole.admin) {
            log.warn("비관리자가 스타일 이미지 추가 시도: userId = {}, role = {}", user.getUserId(), user.getRole());
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        log.info("스타일 이미지 URL 추가: userId = {}, categoryId = {}, imageUrl = {}", user.getUserId(), categoryId, imageUrl);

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
            @ApiResponse(responseCode = "403", description = "관리자 권한 필요"),
            @ApiResponse(responseCode = "404", description = "스타일 이미지를 찾을 수 없음")
    })
    public ResponseEntity<Void> deleteStyleImage(
            @AuthenticationPrincipal User user,
            @Parameter(description = "스타일 이미지 ID") @PathVariable Integer imageId) {

        // 관리자 권한 체크
        if (user.getRole() != User.UserRole.admin) {
            log.warn("비관리자가 스타일 이미지 삭제 시도: userId = {}, role = {}", user.getUserId(), user.getRole());
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        log.info("스타일 이미지 삭제: userId = {}, imageId = {}", user.getUserId(), imageId);
        styleImageService.deleteStyleImage(imageId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/categories")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "스타일 카테고리 추가", description = "새로운 스타일 카테고리를 추가합니다. (관리자 기능)")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "추가 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자"),
            @ApiResponse(responseCode = "403", description = "관리자 권한 필요")
    })
    public ResponseEntity<StyleCategoryDto> createStyleCategory(
            @AuthenticationPrincipal User user,
            @Parameter(description = "카테고리명 (영문)", required = true) @RequestParam String categoryName,
            @Parameter(description = "표시명 (한글)", required = true) @RequestParam String displayName,
            @Parameter(description = "설명") @RequestParam(required = false) String description) {

        // 관리자 권한 체크
        if (user.getRole() != User.UserRole.admin) {
            log.warn("비관리자가 스타일 카테고리 추가 시도: userId = {}, role = {}", user.getUserId(), user.getRole());
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        log.info("스타일 카테고리 추가: userId = {}, categoryName = {}, displayName = {}",
                user.getUserId(), categoryName, displayName);

        StyleCategoryDto category = styleCategoryService.createStyleCategory(
                categoryName, displayName, description);

        return ResponseEntity.status(HttpStatus.CREATED).body(category);
    }

    @PutMapping("/categories/{categoryId}")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "스타일 카테고리 수정", description = "스타일 카테고리 정보를 수정합니다. (관리자 기능)")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "수정 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자"),
            @ApiResponse(responseCode = "403", description = "관리자 권한 필요"),
            @ApiResponse(responseCode = "404", description = "카테고리를 찾을 수 없음")
    })
    public ResponseEntity<StyleCategoryDto> updateStyleCategory(
            @AuthenticationPrincipal User user,
            @Parameter(description = "스타일 카테고리 ID") @PathVariable Integer categoryId,
            @Parameter(description = "카테고리명 (영문)") @RequestParam(required = false) String categoryName,
            @Parameter(description = "표시명 (한글)") @RequestParam(required = false) String displayName,
            @Parameter(description = "설명") @RequestParam(required = false) String description,
            @Parameter(description = "활성 상태") @RequestParam(required = false) Boolean isActive) {

        // 관리자 권한 체크
        if (user.getRole() != User.UserRole.admin) {
            log.warn("비관리자가 스타일 카테고리 수정 시도: userId = {}, role = {}", user.getUserId(), user.getRole());
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        log.info("스타일 카테고리 수정: userId = {}, categoryId = {}", user.getUserId(), categoryId);

        StyleCategoryDto category = styleCategoryService.updateStyleCategory(
                categoryId, categoryName, displayName, description, isActive);

        return ResponseEntity.ok(category);
    }

    @PostMapping(value = "/categories/{categoryId}/images/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "스타일 이미지 파일 업로드", description = "스타일 카테고리에 이미지 파일을 업로드합니다. (관리자 기능)")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "업로드 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 파일 형식 또는 크기"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자"),
            @ApiResponse(responseCode = "403", description = "관리자 권한 필요"),
            @ApiResponse(responseCode = "404", description = "스타일 카테고리를 찾을 수 없음")
    })
    public ResponseEntity<StyleImageDto> uploadStyleImage(
            @AuthenticationPrincipal User user,
            @Parameter(description = "스타일 카테고리 ID") @PathVariable Integer categoryId,
            @Parameter(description = "업로드할 이미지 파일", required = true) @RequestParam("file") MultipartFile file,
            @Parameter(description = "이미지 이름") @RequestParam(required = false) String imageName,
            @Parameter(description = "이미지 설명") @RequestParam(required = false) String description,
            @Parameter(description = "표시 순서") @RequestParam(required = false) Integer displayOrder) {

        // 관리자 권한 체크
        if (user.getRole() != User.UserRole.admin) {
            log.warn("비관리자가 스타일 이미지 업로드 시도: userId = {}, role = {}", user.getUserId(), user.getRole());
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        log.info("스타일 이미지 파일 업로드: userId = {}, categoryId = {}, fileName = {}",
                user.getUserId(), categoryId, file.getOriginalFilename());

        try {
            // 파일을 S3에 업로드하고 URL 획득
            String imageUrl = imageUploadService.uploadStyleImage(file, categoryId);

            // StyleImage 생성
            StyleImageDto styleImage = styleImageService.addStyleImageByUrl(
                    categoryId, imageUrl, imageName, description, displayOrder);

            return ResponseEntity.ok(styleImage);

        } catch (IllegalArgumentException e) {
            log.error("잘못된 파일 업로드 요청: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("스타일 이미지 업로드 실패: userId = {}, categoryId = {}", user.getUserId(), categoryId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
}