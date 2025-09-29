package com.ssafy.oq.outfit.controller;

import com.ssafy.oq.outfit.dto.OutfitItemRequestDto;
import com.ssafy.oq.outfit.dto.OutfitItemResponseDto;
import com.ssafy.oq.outfit.service.OutfitItemService;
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

@Tag(name = "Outfit Item", description = "코디 아이템 관리 API")
@RestController
@RequestMapping("/api/outfit-items")
@RequiredArgsConstructor
public class OutfitItemController {

    private final OutfitItemService outfitItemService;

    /**
     * 코디 아이템 생성
     * @param user 인증된 사용자
     * @param requestDto 코디 아이템 생성 요청 DTO
     * @return 생성된 코디 아이템 정보
     */
    @Operation(summary = "코디 아이템 생성", description = "코디 추천에 새로운 아이템을 추가합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "코디 아이템 생성 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @PostMapping
    public ResponseEntity<OutfitItemResponseDto> createOutfitItem(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Valid @RequestBody OutfitItemRequestDto requestDto) {

        OutfitItemResponseDto response = outfitItemService.createOutfitItem(user.getUserId(), requestDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * 코디 아이템 상세 조회
     * @param user 인증된 사용자
     * @param outfitItemId 코디 아이템 ID
     * @return 코디 아이템 상세 정보
     */
    @Operation(summary = "코디 아이템 상세 조회", description = "특정 코디 아이템의 상세 정보를 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "404", description = "코디 아이템을 찾을 수 없음"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @GetMapping("/{outfitItemId}")
    public ResponseEntity<OutfitItemResponseDto> getOutfitItem(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "코디 아이템 ID") @PathVariable Integer outfitItemId) {

        OutfitItemResponseDto response = outfitItemService.getOutfitItemById(user.getUserId(), outfitItemId);
        return ResponseEntity.ok(response);
    }

    /**
     * 코디별 아이템 목록 조회
     * @param outfitId 코디 추천 ID
     * @return 해당 코디의 아이템 목록
     */
    @Operation(summary = "코디별 아이템 목록 조회", description = "특정 코디 추천에 포함된 모든 아이템들을 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "404", description = "코디 추천을 찾을 수 없음")
    })
    @GetMapping("/outfit/{outfitId}")
    public ResponseEntity<List<OutfitItemResponseDto>> getOutfitItemsByOutfit(
            @Parameter(description = "코디 추천 ID") @PathVariable Integer outfitId) {

        List<OutfitItemResponseDto> responses = outfitItemService.getOutfitItemsByOutfitId(outfitId);
        return ResponseEntity.ok(responses);
    }

    /**
     * 옷장 아이템별 코디 목록 조회
     * @param closetId 옷장 아이템 ID
     * @return 해당 옷장 아이템이 사용된 코디 목록
     */
    @Operation(summary = "옷장 아이템별 코디 목록 조회", description = "특정 옷장 아이템이 사용된 모든 코디들을 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "404", description = "옷장 아이템을 찾을 수 없음")
    })
    @GetMapping("/closet/{closetId}")
    public ResponseEntity<List<OutfitItemResponseDto>> getOutfitItemsByCloset(
            @Parameter(description = "옷장 아이템 ID") @PathVariable Integer closetId) {

        List<OutfitItemResponseDto> responses = outfitItemService.getOutfitItemsByClosetId(closetId);
        return ResponseEntity.ok(responses);
    }

    /**
     * 코디별 아이템 타입 필터링 조회
     * @param outfitId 코디 추천 ID
     * @param itemType 아이템 타입
     * @return 해당 코디의 특정 타입 아이템 목록
     */
    @Operation(summary = "코디별 아이템 타입 필터링 조회", description = "특정 코디에서 지정된 아이템 타입의 아이템들만 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "404", description = "코디 추천을 찾을 수 없음")
    })
    @GetMapping("/outfit/{outfitId}/item-type/{itemType}")
    public ResponseEntity<List<OutfitItemResponseDto>> getOutfitItemsByOutfitAndType(
            @Parameter(description = "코디 추천 ID") @PathVariable Integer outfitId,
            @Parameter(description = "아이템 타입") @PathVariable String itemType) {

        List<OutfitItemResponseDto> responses = outfitItemService.getOutfitItemsByOutfitIdAndItemType(outfitId, itemType);
        return ResponseEntity.ok(responses);
    }

    /**
     * 내 코디 아이템 목록 조회
     * @param user 인증된 사용자
     * @return 사용자의 모든 코디 아이템 목록
     */
    @Operation(summary = "내 코디 아이템 목록 조회", description = "현재 사용자의 모든 코디 아이템들을 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @GetMapping("/my-items")
    public ResponseEntity<List<OutfitItemResponseDto>> getMyOutfitItems(
            @Parameter(hidden = true) @AuthenticationPrincipal User user) {

        List<OutfitItemResponseDto> responses = outfitItemService.getOutfitItemsByUserId(user.getUserId());
        return ResponseEntity.ok(responses);
    }

    /**
     * 코디 아이템 수정
     * @param user 인증된 사용자
     * @param outfitItemId 코디 아이템 ID
     * @param requestDto 코디 아이템 수정 요청 DTO
     * @return 수정된 코디 아이템 정보
     */
    @Operation(summary = "코디 아이템 수정", description = "자신의 코디 아이템을 수정합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "수정 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "404", description = "코디 아이템을 찾을 수 없음"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @PutMapping("/{outfitItemId}")
    public ResponseEntity<OutfitItemResponseDto> updateOutfitItem(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "코디 아이템 ID") @PathVariable Integer outfitItemId,
            @Valid @RequestBody OutfitItemRequestDto requestDto) {

        OutfitItemResponseDto response = outfitItemService.updateOutfitItem(user.getUserId(), outfitItemId, requestDto);
        return ResponseEntity.ok(response);
    }

    /**
     * 코디 아이템 삭제
     * @param user 인증된 사용자
     * @param outfitItemId 코디 아이템 ID
     */
    @Operation(summary = "코디 아이템 삭제", description = "자신의 코디 아이템을 삭제합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "삭제 성공"),
            @ApiResponse(responseCode = "404", description = "코디 아이템을 찾을 수 없음"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @DeleteMapping("/{outfitItemId}")
    public ResponseEntity<Void> deleteOutfitItem(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "코디 아이템 ID") @PathVariable Integer outfitItemId) {

        outfitItemService.deleteOutfitItem(user.getUserId(), outfitItemId);
        return ResponseEntity.noContent().build();
    }

    /**
     * 코디별 아이템 일괄 삭제
     * @param outfitId 코디 추천 ID
     */
    @Operation(summary = "코디별 아이템 일괄 삭제", description = "특정 코디에 포함된 모든 아이템들을 삭제합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "삭제 성공"),
            @ApiResponse(responseCode = "404", description = "코디 추천을 찾을 수 없음")
    })
    @DeleteMapping("/outfit/{outfitId}")
    public ResponseEntity<Void> deleteOutfitItemsByOutfit(
            @Parameter(description = "코디 추천 ID") @PathVariable Integer outfitId) {

        outfitItemService.deleteOutfitItemsByOutfitId(outfitId);
        return ResponseEntity.noContent().build();
    }

    /**
     * 코디 아이템 존재 여부 확인
     * @param user 인증된 사용자
     * @param outfitItemId 코디 아이템 ID
     * @return 존재 여부
     */
    @Operation(summary = "코디 아이템 존재 여부 확인", description = "지정된 코디 아이템이 사용자의 소유인지 확인합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "확인 성공"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @GetMapping("/{outfitItemId}/exists")
    public ResponseEntity<Boolean> checkOutfitItemExists(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "코디 아이템 ID") @PathVariable Integer outfitItemId) {

        boolean exists = outfitItemService.existsByUserIdAndOutfitItemId(user.getUserId(), outfitItemId);
        return ResponseEntity.ok(exists);
    }

    /**
     * 다음 표시 순서 조회
     * @param outfitId 코디 추천 ID
     * @return 다음 사용 가능한 표시 순서 번호
     */
    @Operation(summary = "다음 표시 순서 조회", description = "특정 코디에서 다음으로 사용할 수 있는 표시 순서 번호를 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "404", description = "코디 추천을 찾을 수 없음")
    })
    @GetMapping("/outfit/{outfitId}/next-order")
    public ResponseEntity<Integer> getNextDisplayOrder(
            @Parameter(description = "코디 추천 ID") @PathVariable Integer outfitId) {

        Integer nextOrder = outfitItemService.getNextDisplayOrder(outfitId);
        return ResponseEntity.ok(nextOrder);
    }
}