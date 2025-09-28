package com.ssafy.oq.closet.controller;

import com.ssafy.oq.category.entity.Category;
import com.ssafy.oq.category.repository.CategoryRepository;
import com.ssafy.oq.closet.dto.*;
import com.ssafy.oq.closet.entity.UserCloset;
import com.ssafy.oq.closet.repository.UserClosetRepository;
import com.ssafy.oq.closet.service.UserClosetService;
import com.ssafy.oq.image.service.ImageUploadService;
import com.ssafy.oq.user.entity.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.Objects;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@Controller
@RequestMapping("/api/closets")
@RequiredArgsConstructor
@Tag(name = "UserCloset", description = "사용자 옷장 관리 API")
public class UserClosetController {

    private final UserClosetService userClosetService;
    private final CategoryRepository categoryRepository;
    private final ImageUploadService imageUploadService;


    @Operation(
        summary = "내 옷장 아이템 조회", 
        description = "현재 로그인한 사용자의 옷장에 있는 아이템들을 조회합니다. 카테고리 ID를 전달하면 해당 카테고리의 아이템만 조회됩니다.",
        security = @SecurityRequirement(name = "bearerAuth")
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "옷장 아이템 조회 성공"),
        @ApiResponse(responseCode = "401", description = "인증 실패"),
        @ApiResponse(responseCode = "404", description = "카테고리를 찾을 수 없음")
    })
    @GetMapping("/items")
    public ResponseEntity<List<UserCloset>> getUserClosetByUser(
            @Parameter(description = "현재 로그인한 사용자", hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "카테고리 ID (선택사항)", example = "1") @RequestParam(value = "categoryId", required = false) Integer categoryId){
        List<UserCloset> userClosetList;
        // categoryId 가 존재할때 -> category별로 조회하고자 할때
        if(categoryId != null){
            Category category = categoryRepository.getReferenceById(categoryId);
            userClosetList = userClosetService.getUserClosetByCategory(user,category.getCategoryName());
        }
        // categoryId가 존재하지 않을때 -> 회원이 가지고 있는 모든
        else{
            userClosetList = userClosetService.getUserClosetByUser(user);
        }

        // 이미지 URL들을 Presigned URL로 변환
        for (UserCloset item : userClosetList) {
            // itemImageUrl을 Presigned URL로 변환
            if (item.getItemImageUrl() != null && !item.getItemImageUrl().isEmpty()) {
                String presignedItemImageUrl = imageUploadService.createPublicAccessibleUrl(item.getItemImageUrl());
                item.setItemImageUrl(presignedItemImageUrl);
            }

            // tryOnImageUrl도 S3 URL인 경우 Presigned URL로 변환
            if (item.getTryOnImageUrl() != null && !item.getTryOnImageUrl().isEmpty()) {
                // S3 URL인지 확인 (S3 버킷 이름 포함 여부로 판단)
                if (item.getTryOnImageUrl().contains("s3.") || item.getTryOnImageUrl().contains("amazonaws.com")) {
                    try {
                        String presignedTryOnImageUrl = imageUploadService.createPublicAccessibleUrl(item.getTryOnImageUrl());
                        item.setTryOnImageUrl(presignedTryOnImageUrl);
                    } catch (Exception e) {
                        // 변환 실패 시 원본 URL 유지
                    }
                }
            }
        }


        return ResponseEntity.ok(userClosetList);
    }

    @Operation(
        summary = "옷장 아이템 상세 조회",
        description = "특정 옷장 아이템의 상세 정보를 조회합니다.",
        security = @SecurityRequirement(name = "bearerAuth")
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "옷장 아이템 상세 조회 성공"),
        @ApiResponse(responseCode = "404", description = "옷장 아이템을 찾을 수 없음")
    })
    @GetMapping("/items/{userClosetId}")
    public ResponseEntity<UserClosetDto> getUserClosetByUserClosetId(
            @Parameter(description = "옷장 아이템 ID", example = "1") @PathVariable int userClosetId){
        UserClosetDto userClosetDto = userClosetService.getUserClosetById(userClosetId);

        // 이미지 URL들을 Presigned URL로 변환
        String presignedItemImageUrl = userClosetDto.getItemImageUrl();
        String presignedTryOnImageUrl = userClosetDto.getTryOnImageUrl();

        // itemImageUrl을 Presigned URL로 변환
        if (userClosetDto.getItemImageUrl() != null && !userClosetDto.getItemImageUrl().isEmpty()) {
            presignedItemImageUrl = imageUploadService.createPublicAccessibleUrl(userClosetDto.getItemImageUrl());
        }

        // tryOnImageUrl도 S3 URL인 경우 Presigned URL로 변환
        if (userClosetDto.getTryOnImageUrl() != null && !userClosetDto.getTryOnImageUrl().isEmpty()) {
            if (userClosetDto.getTryOnImageUrl().contains("s3.") || userClosetDto.getTryOnImageUrl().contains("amazonaws.com")) {
                try {
                    presignedTryOnImageUrl = imageUploadService.createPublicAccessibleUrl(userClosetDto.getTryOnImageUrl());
                } catch (Exception e) {
                    // 변환 실패 시 원본 URL 유지
                }
            }
        }

        // 변환된 URL들로 새로운 DTO 객체 생성
        userClosetDto = UserClosetDto.builder()
                .userClosetId(userClosetDto.getUserClosetId())
                .user(userClosetDto.getUser())
                .categoryName(userClosetDto.getCategoryName())
                .itemName(userClosetDto.getItemName())
                .brand(userClosetDto.getBrand())
                .color(userClosetDto.getColor())
                .size(userClosetDto.getSize())
                .material(userClosetDto.getMaterial())
                .purchaseDate(userClosetDto.getPurchaseDate())
                .itemImageUrl(presignedItemImageUrl)
                .tryOnImageUrl(presignedTryOnImageUrl)
                .notes(userClosetDto.getNotes())
                .isFavorite(userClosetDto.getIsFavorite())
                .setId(userClosetDto.getSetId())
                .setName(userClosetDto.getSetName())
                .createdAt(userClosetDto.getCreatedAt())
                .updatedAt(userClosetDto.getUpdatedAt())
                .build();

        return ResponseEntity.ok(userClosetDto);
    }

    @Operation(
        summary = "옷장 아이템 추가",
        description = "사용자의 옷장에 새로운 아이템을 추가합니다.",
        security = @SecurityRequirement(name = "bearerAuth")
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "옷장 아이템 추가 성공"),
        @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
        @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @PostMapping("/items")
    public ResponseEntity<UserClosetAddRequestDto> AddResponseDtoResponseEntity(
            @Parameter(description = "추가할 옷장 아이템 정보") @RequestBody UserClosetAddRequestDto AddCloset){


        try {
            userClosetService.AddUserCloset(AddCloset);
            return ResponseEntity.ok(AddCloset);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(null);
        }
    }

    @Operation(
        summary = "옷장 아이템 수정",
        description = "특정 옷장 아이템의 정보를 수정합니다.",
        security = @SecurityRequirement(name = "bearerAuth")
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "옷장 아이템 수정 성공"),
        @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
        @ApiResponse(responseCode = "401", description = "인증 실패"),
        @ApiResponse(responseCode = "404", description = "옷장 아이템을 찾을 수 없음")
    })
    @PutMapping("/items/{userClosetId}")
    public ResponseEntity<UserClosetUpdateResponseDto> updateResponseDtoResponseEntity(
            @Parameter(description = "수정할 옷장 아이템 정보") @RequestBody UserClosetUpdateRequestDto updateRequestDto,
            @Parameter(description = "옷장 아이템 ID", example = "1") @PathVariable int userClosetId){
      return ResponseEntity.ok(userClosetService.fixUserCloset(userClosetId, updateRequestDto));
    }

    @Operation(
        summary = "옷장 아이템 삭제",
        description = "특정 옷장 아이템을 삭제합니다. 본인의 아이템만 삭제할 수 있습니다.",
        security = @SecurityRequirement(name = "bearerAuth")
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "옷장 아이템 삭제 성공 또는 권한 없음"),
        @ApiResponse(responseCode = "401", description = "인증 실패"),
        @ApiResponse(responseCode = "404", description = "옷장 아이템을 찾을 수 없음")
    })
    @DeleteMapping("/items/{userClosetId}")
    public ResponseEntity<String> deleteUserClosetEntity(
            @Parameter(description = "옷장 아이템 ID", example = "1") @PathVariable int userClosetId,
            @Parameter(description = "현재 로그인한 사용자", hidden = true) @AuthenticationPrincipal User user){
        UserClosetDto userCloset = userClosetService.getUserClosetById(userClosetId);
        // 신원 확인 -> 자기 것 아니면 못지우게 하기 위한 코드 부분
        if(Objects.equals(user.getUserId(), userCloset.getUser().getUserId())){
            userClosetService.deleteUserCloset(userClosetId);
            return ResponseEntity.ok("삭제에 성공하였습니다");
        }
        else{
            return ResponseEntity.ok("해당 사용자는 삭제 권한이 없습니다. ");
        }

    }

    @Operation(
        summary = "옷장 아이템 즐겨찾기 토글",
        description = "특정 옷장 아이템의 즐겨찾기 상태를 토글합니다.",
        security = @SecurityRequirement(name = "bearerAuth")
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "즐겨찾기 토글 성공"),
        @ApiResponse(responseCode = "401", description = "인증 실패"),
        @ApiResponse(responseCode = "404", description = "옷장 아이템을 찾을 수 없음")
    })
    @PatchMapping("/items/{userClosetId}/favorite")
    public ResponseEntity<Boolean> toggleFavorite(
            @Parameter(description = "옷장 아이템 ID", example = "1") @PathVariable int userClosetId){
       Boolean toggleResult =  userClosetService.toggleFavorite(userClosetId);
       return ResponseEntity.ok(toggleResult);
    }

    @Operation(
        summary = "옷장 아이템 이미지 업로드",
        description = "특정 옷장 아이템에 이미지를 업로드하고 이미지 URL을 반환합니다.",
        security = @SecurityRequirement(name = "bearerAuth")
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "이미지 업로드 성공"),
        @ApiResponse(responseCode = "400", description = "잘못된 요청 또는 파일 형식"),
        @ApiResponse(responseCode = "401", description = "인증 실패"),
        @ApiResponse(responseCode = "404", description = "옷장 아이템을 찾을 수 없음")
    })
    @PostMapping("/items/{userClosetId}/image")
    public ResponseEntity<String> uploadUserClosetImage(
            @Parameter(description = "옷장 아이템 ID", example = "1") @PathVariable int userClosetId,
            @Parameter(description = "업로드할 이미지 파일") @RequestParam("image") MultipartFile image,
            @Parameter(description = "현재 로그인한 사용자", hidden = true) @AuthenticationPrincipal User user) {

        // 파일 유효성 검사
        if (image.isEmpty()) {
            return ResponseEntity.badRequest().body("이미지 파일이 비어있습니다.");
        }

        try {
            // S3에 이미지 업로드
            String imageUrl = imageUploadService.uploadClosetImage(image, user.getUserId());

            // 옷장 아이템의 이미지 URL 업데이트 로직이 필요하다면 여기에 추가
            // userClosetService.updateImageUrl(userClosetId, imageUrl);

            return ResponseEntity.ok(imageUrl);

        } catch (Exception e) {
            return ResponseEntity.badRequest().body("이미지 업로드에 실패했습니다: " + e.getMessage());
        }
    }

    @Operation(
        summary = "AI 추천 아이템 이미지 업로드",
        description = "AI 추천 아이템의 이미지를 S3에 업로드하고 URL을 반환합니다.",
        security = @SecurityRequirement(name = "bearerAuth")
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "이미지 업로드 성공"),
        @ApiResponse(responseCode = "400", description = "잘못된 요청 또는 파일 형식"),
        @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @PostMapping("/items/temp/image")
    public ResponseEntity<String> uploadTempClosetImage(
            @Parameter(description = "업로드할 이미지 파일") @RequestParam("image") MultipartFile image,
            @Parameter(description = "현재 로그인한 사용자", hidden = true) @AuthenticationPrincipal User user) {

        // 파일 유효성 검사
        if (image.isEmpty()) {
            return ResponseEntity.badRequest().body("이미지 파일이 비어있습니다.");
        }

        try {
            // S3에 이미지 업로드
            String imageUrl = imageUploadService.uploadClosetImage(image, user.getUserId());
            return ResponseEntity.ok(imageUrl);

        } catch (Exception e) {
            return ResponseEntity.badRequest().body("이미지 업로드에 실패했습니다: " + e.getMessage());
        }
    }
}
