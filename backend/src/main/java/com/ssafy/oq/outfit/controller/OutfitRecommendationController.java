package com.ssafy.oq.outfit.controller;

import com.ssafy.oq.outfit.dto.OutfitRecommendationRequestDto;
import com.ssafy.oq.outfit.dto.OutfitRecommendationResponseDto;
import com.ssafy.oq.outfit.service.OutfitRecommendationService;
import com.ssafy.oq.user.entity.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;

@Tag(name = "Outfit Recommendation", description = "코디 추천 관리 API")
@RestController
@RequestMapping("/api/outfits")
@RequiredArgsConstructor
public class OutfitRecommendationController {

    private final OutfitRecommendationService outfitRecommendationService;

    /**
     * 코디 추천 생성
     * @param user 인증된 사용자
     * @param requestDto 코디 추천 생성 요청 DTO
     * @return 생성된 코디 추천 정보
     */
    @Operation(summary = "코디 추천 생성", description = "새로운 코디 추천을 생성합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "코디 추천 생성 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @PostMapping
    public ResponseEntity<OutfitRecommendationResponseDto> createOutfitRecommendation(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Valid @RequestBody OutfitRecommendationRequestDto requestDto) {

        OutfitRecommendationResponseDto response = outfitRecommendationService.createOutfitRecommendation(user.getUserId(), requestDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * 코디 추천 상세 조회
     * @param user 인증된 사용자
     * @param outfitId 코디 추천 ID
     * @return 코디 추천 상세 정보
     */
    @Operation(summary = "코디 추천 상세 조회", description = "특정 코디 추천의 상세 정보를 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "404", description = "코디 추천을 찾을 수 없음"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @GetMapping("/{outfitId}")
    public ResponseEntity<OutfitRecommendationResponseDto> getOutfitRecommendation(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "코디 추천 ID") @PathVariable Integer outfitId) {

        OutfitRecommendationResponseDto response = outfitRecommendationService.getOutfitRecommendationById(user.getUserId(), outfitId);
        return ResponseEntity.ok(response);
    }

    /**
     * 내 코디 추천 목록 조회
     * @param user 인증된 사용자
     * @return 사용자의 코디 추천 목록
     */
    @Operation(summary = "내 코디 추천 목록 조회", description = "현재 사용자의 모든 코디 추천을 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @GetMapping
    public ResponseEntity<List<OutfitRecommendationResponseDto>> getMyOutfitRecommendations(
            @Parameter(hidden = true) @AuthenticationPrincipal User user) {

        List<OutfitRecommendationResponseDto> responses = outfitRecommendationService.getOutfitRecommendationsByUserId(user.getUserId());
        return ResponseEntity.ok(responses);
    }


    /**
     * 저장된 코디 추천 목록 조회
     * @param user 인증된 사용자
     * @return 사용자가 저장한 코디 추천 목록
     */
    @Operation(summary = "저장된 코디 추천 목록 조회", description = "사용자가 저장한 코디 추천들을 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @GetMapping("/saved")
    public ResponseEntity<List<OutfitRecommendationResponseDto>> getSavedOutfitRecommendations(
            @Parameter(hidden = true) @AuthenticationPrincipal User user) {

        List<OutfitRecommendationResponseDto> responses = outfitRecommendationService.getSavedOutfitRecommendationsByUserId(user.getUserId());
        return ResponseEntity.ok(responses);
    }

    /**
     * 세션별 코디 추천 목록 조회
     * @param sessionId 채팅 세션 ID
     * @return 해당 세션의 코디 추천 목록
     */
    @Operation(summary = "세션별 코디 추천 목록 조회", description = "특정 채팅 세션에서 생성된 코디 추천들을 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "404", description = "세션을 찾을 수 없음")
    })
    @GetMapping("/session/{sessionId}")
    public ResponseEntity<List<OutfitRecommendationResponseDto>> getOutfitRecommendationsBySession(
            @Parameter(description = "채팅 세션 ID") @PathVariable Integer sessionId) {

        List<OutfitRecommendationResponseDto> responses = outfitRecommendationService.getOutfitRecommendationsBySessionId(sessionId);
        return ResponseEntity.ok(responses);
    }

    /**
     * 스타일 카테고리별 코디 추천 목록 조회
     * @param styleCategoryId 스타일 카테고리 ID
     * @return 해당 스타일 카테고리의 코디 추천 목록
     */
    @Operation(summary = "스타일 카테고리별 코디 추천 목록 조회", description = "특정 스타일 카테고리의 코디 추천들을 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "404", description = "스타일 카테고리를 찾을 수 없음")
    })
    @GetMapping("/style-category/{styleCategoryId}")
    public ResponseEntity<List<OutfitRecommendationResponseDto>> getOutfitRecommendationsByStyleCategory(
            @Parameter(description = "스타일 카테고리 ID") @PathVariable Integer styleCategoryId) {

        List<OutfitRecommendationResponseDto> responses = outfitRecommendationService.getOutfitRecommendationsByStyleCategoryId(styleCategoryId);
        return ResponseEntity.ok(responses);
    }

    /**
     * 코디 추천 검색
     * @param user 인증된 사용자
     * @param keyword 검색 키워드
     * @return 검색 결과 코디 추천 목록
     */
    @Operation(summary = "코디 추천 검색", description = "코디명, 상황, 계절, 날씨를 기준으로 코디 추천을 검색합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "검색 성공"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @GetMapping("/search")
    public ResponseEntity<List<OutfitRecommendationResponseDto>> searchOutfitRecommendations(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "검색 키워드") @RequestParam String keyword) {

        List<OutfitRecommendationResponseDto> responses = outfitRecommendationService.searchOutfitRecommendations(user.getUserId(), keyword);
        return ResponseEntity.ok(responses);
    }

    /**
     * 평점별 코디 추천 목록 조회
     * @param user 인증된 사용자
     * @param minRating 최소 평점
     * @return 지정된 평점 이상의 코디 추천 목록
     */
    @Operation(summary = "평점별 코디 추천 목록 조회", description = "지정된 최소 평점 이상의 코디 추천들을 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @GetMapping("/rating")
    public ResponseEntity<List<OutfitRecommendationResponseDto>> getOutfitRecommendationsByRating(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "최소 평점 (1-5)") @RequestParam Integer minRating) {

        List<OutfitRecommendationResponseDto> responses = outfitRecommendationService.getOutfitRecommendationsByRating(user.getUserId(), minRating);
        return ResponseEntity.ok(responses);
    }

    /**
     * 코디 추천 수정
     * @param user 인증된 사용자
     * @param outfitId 코디 추천 ID
     * @param requestDto 코디 추천 수정 요청 DTO
     * @return 수정된 코디 추천 정보
     */
    @Operation(summary = "코디 추천 수정", description = "자신의 코디 추천을 수정합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "수정 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "404", description = "코디 추천을 찾을 수 없음"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @PutMapping("/{outfitId}")
    public ResponseEntity<OutfitRecommendationResponseDto> updateOutfitRecommendation(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "코디 추천 ID") @PathVariable Integer outfitId,
            @Valid @RequestBody OutfitRecommendationRequestDto requestDto) {

        OutfitRecommendationResponseDto response = outfitRecommendationService.updateOutfitRecommendation(user.getUserId(), outfitId, requestDto);
        return ResponseEntity.ok(response);
    }

    /**
     * 코디 추천 저장 상태 토글
     * @param user 인증된 사용자
     * @param outfitId 코디 추천 ID
     * @return 업데이트된 코디 추천 정보
     */
    @Operation(summary = "코디 추천 저장 상태 토글", description = "코디 추천의 저장 상태를 토글합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "업데이트 성공"),
            @ApiResponse(responseCode = "404", description = "코디 추천을 찾을 수 없음"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @PatchMapping("/{outfitId}/save")
    public ResponseEntity<OutfitRecommendationResponseDto> toggleSaveStatus(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "코디 추천 ID") @PathVariable Integer outfitId) {

        OutfitRecommendationResponseDto response = outfitRecommendationService.toggleSaveStatus(user.getUserId(), outfitId);
        return ResponseEntity.ok(response);
    }

    /**
     * 코디 추천 삭제
     * @param user 인증된 사용자
     * @param outfitId 코디 추천 ID
     */
    @Operation(summary = "코디 추천 삭제", description = "자신의 코디 추천을 삭제합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "삭제 성공"),
            @ApiResponse(responseCode = "404", description = "코디 추천을 찾을 수 없음"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @DeleteMapping("/{outfitId}")
    public ResponseEntity<Void> deleteOutfitRecommendation(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "코디 추천 ID") @PathVariable Integer outfitId) {

        outfitRecommendationService.deleteOutfitRecommendation(user.getUserId(), outfitId);
        return ResponseEntity.noContent().build();
    }

    /**
     * 코디 추천 존재 여부 확인
     * @param user 인증된 사용자
     * @param outfitId 코디 추천 ID
     * @return 존재 여부
     */
    @Operation(summary = "코디 추천 존재 여부 확인", description = "지정된 코디 추천이 사용자의 소유인지 확인합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "확인 성공"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @GetMapping("/{outfitId}/exists")
    public ResponseEntity<Boolean> checkOutfitExists(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "코디 추천 ID") @PathVariable Integer outfitId) {

        boolean exists = outfitRecommendationService.existsByUserIdAndOutfitId(user.getUserId(), outfitId);
        return ResponseEntity.ok(exists);
    }
}