package com.ssafy.oq.image.controller;

import com.ssafy.oq.image.dto.ImageUploadResponseDto;
import com.ssafy.oq.image.service.ImageUploadService;
import com.ssafy.oq.user.entity.User;
import com.ssafy.oq.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@Slf4j
@RestController
@RequestMapping("/api/images")
@RequiredArgsConstructor
@Tag(name = "Image", description = "이미지 업로드 관리 API")
public class ImageController {

    private final ImageUploadService imageUploadService;
    private final UserService userService;

    @PostMapping(value = "/model-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
        summary = "모델 이미지 업로드",
        description = "사용자의 전신 사진 또는 마네킹 이미지를 S3에 업로드하고 사용자 정보를 업데이트합니다.",
        security = @SecurityRequirement(name = "bearerAuth")
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "이미지 업로드 성공"),
        @ApiResponse(responseCode = "400", description = "잘못된 파일 형식 또는 크기"),
        @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자"),
        @ApiResponse(responseCode = "500", description = "S3 업로드 실패")
    })
    public ResponseEntity<ImageUploadResponseDto> uploadModelImage(
            @Parameter(description = "업로드할 이미지 파일 (JPEG, PNG 형식, 최대 10MB)", required = true)
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal User user) {
        
        log.info("Model image upload request from user: {}", user.getUserId());
        
        try {
            // 기존 이미지가 있다면 삭제
            if (user.getModelImg() != null && !user.getModelImg().isEmpty()) {
                imageUploadService.deleteModelImage(user.getModelImg());
            }
            
            // 새 이미지 업로드
            String imageUrl = imageUploadService.uploadModelImage(file, user.getUserId());
            
            // 사용자 정보 업데이트
            userService.updateModelImage(user.getUserId(), imageUrl);
            
            ImageUploadResponseDto response = ImageUploadResponseDto.success(imageUrl);
            return ResponseEntity.ok(response);
            
        } catch (IllegalArgumentException e) {
            log.error("Invalid file upload request: {}", e.getMessage());
            return ResponseEntity.badRequest()
                    .body(ImageUploadResponseDto.builder()
                            .message(e.getMessage())
                            .build());
        } catch (Exception e) {
            log.error("Failed to upload model image for user: {}", user.getUserId(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ImageUploadResponseDto.builder()
                            .message("Failed to upload image")
                            .build());
        }
    }

    @DeleteMapping("/model-image")
    @Operation(
        summary = "모델 이미지 삭제",
        description = "사용자의 모델 이미지를 S3에서 삭제하고 사용자 정보를 업데이트합니다.",
        security = @SecurityRequirement(name = "bearerAuth")
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "이미지 삭제 성공"),
        @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자"),
        @ApiResponse(responseCode = "404", description = "삭제할 이미지가 없음")
    })
    public ResponseEntity<ImageUploadResponseDto> deleteModelImage(@AuthenticationPrincipal User user) {
        
        log.info("Model image delete request from user: {}", user.getUserId());
        
        try {
            if (user.getModelImg() == null || user.getModelImg().isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(ImageUploadResponseDto.builder()
                                .message("No image to delete")
                                .build());
            }
            
            // S3에서 이미지 삭제
            imageUploadService.deleteModelImage(user.getModelImg());
            
            // 사용자 정보 업데이트 (이미지 URL null로 설정)
            userService.updateModelImage(user.getUserId(), null);
            
            return ResponseEntity.ok(ImageUploadResponseDto.builder()
                    .message("Image deleted successfully")
                    .build());
                    
        } catch (Exception e) {
            log.error("Failed to delete model image for user: {}", user.getUserId(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ImageUploadResponseDto.builder()
                            .message("Failed to delete image")
                            .build());
        }
    }

    @PostMapping("/default-mannequin")
    @Operation(
        summary = "기본 마네킹 이미지 설정",
        description = "사용자에게 기본 마네킹 이미지를 설정합니다.",
        security = @SecurityRequirement(name = "bearerAuth")
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "기본 마네킹 이미지 설정 성공"),
        @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자")
    })
    public ResponseEntity<ImageUploadResponseDto> setDefaultMannequin(
            @Parameter(description = "마네킹 타입 (male, female)", required = true)
            @RequestParam("type") String mannequinType,
            @AuthenticationPrincipal User user) {
        
        log.info("Default mannequin setting request from user: {}, type: {}", user.getUserId(), mannequinType);
        
        try {
            // 기존 이미지가 있다면 삭제
            if (user.getModelImg() != null && !user.getModelImg().isEmpty()) {
                imageUploadService.deleteModelImage(user.getModelImg());
            }
            
            // 기본 마네킹 이미지 URL 생성
            String defaultImageUrl = generateDefaultMannequinUrl(mannequinType);
            
            // 사용자 정보 업데이트
            userService.updateModelImage(user.getUserId(), defaultImageUrl);
            
            return ResponseEntity.ok(ImageUploadResponseDto.builder()
                    .imageUrl(defaultImageUrl)
                    .message("Default mannequin image set successfully")
                    .build());
                    
        } catch (Exception e) {
            log.error("Failed to set default mannequin for user: {}", user.getUserId(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ImageUploadResponseDto.builder()
                            .message("Failed to set default mannequin")
                            .build());
        }
    }

    private String generateDefaultMannequinUrl(String mannequinType) {
        // 기본 마네킹 이미지 URL을 생성
        // 실제 구현에서는 S3에 업로드된 기본 마네킹 이미지들의 URL을 반환
        String baseUrl = "https://your-bucket-name.s3.ap-northeast-2.amazonaws.com/default-mannequins/";
        
        switch (mannequinType.toLowerCase()) {
            case "male":
                return baseUrl + "male-mannequin.jpg";
            case "female":
                return baseUrl + "female-mannequin.jpg";
            default:
                return baseUrl + "default-mannequin.jpg";
        }
    }
}