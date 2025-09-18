package com.ssafy.oq.ai.controller;

import com.ssafy.oq.ai.dto.ClothingSelectionRequestDto;
import com.ssafy.oq.ai.dto.ClothingSelectionResponseDto;
import com.ssafy.oq.ai.dto.ClothingHistoryResponseDto;
import com.ssafy.oq.ai.service.ClothingSelectionService;
import com.ssafy.oq.user.entity.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Tag(name = "Clothing Selection", description = "의류 선택 및 저장 API")
@RestController
@RequestMapping("/api/clothing")
@RequiredArgsConstructor
@Slf4j
public class ClothingSelectionController {

    private final ClothingSelectionService clothingSelectionService;

    /**
     * 선택된 의류 코디 저장
     * @param user 인증된 사용자
     * @param requestDto 의류 선택 요청 DTO
     * @return 저장된 코디 정보
     */
    @Operation(summary = "의류 선택 저장", description = "사용자가 선택한 의류 코디를 저장합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "의류 선택 저장 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "401", description = "인증 실패"),
            @ApiResponse(responseCode = "500", description = "서버 오류")
    })
    @PostMapping("/select")
    public ResponseEntity<ClothingSelectionResponseDto> selectClothing(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Valid @RequestBody ClothingSelectionRequestDto requestDto) {

        log.info("의류 선택 요청: userId={}, sessionId={}, imageIndex={}",
                user.getUserId(), requestDto.getSessionId(), requestDto.getSelectedImageIndex());

        try {
            // DTO를 Map으로 변환하여 기존 서비스 호출
            Map<String, Object> selectionData = convertToMap(requestDto, user.getUserId());
            Map<String, Object> result = clothingSelectionService.saveSelectedClothing(selectionData);

            // 응답을 DTO로 변환
            ClothingSelectionResponseDto responseDto = convertToSelectionResponseDto(result, requestDto);

            return ResponseEntity.ok(responseDto);
        } catch (Exception e) {
            log.error("의류 선택 저장 실패", e);

            ClothingSelectionResponseDto errorResponse = ClothingSelectionResponseDto.builder()
                    .success(false)
                    .error("선택 저장 실패")
                    .detail(e.getMessage())
                    .build();

            return ResponseEntity.internalServerError().body(errorResponse);
        }
    }

    /**
     * 사용자 코디 히스토리 조회
     * @param user 인증된 사용자
     * @return 코디 히스토리 목록
     */
    @Operation(summary = "코디 히스토리 조회", description = "사용자의 코디 히스토리를 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "히스토리 조회 성공"),
            @ApiResponse(responseCode = "401", description = "인증 실패"),
            @ApiResponse(responseCode = "500", description = "서버 오류")
    })
    @GetMapping("/history")
    public ResponseEntity<ClothingHistoryResponseDto> getClothingHistory(
            @Parameter(hidden = true) @AuthenticationPrincipal User user) {

        log.info("의류 선택 히스토리 조회: userId={}", user.getUserId());

        try {
            Map<String, Object> history = clothingSelectionService.getClothingHistory(user.getUserId());
            ClothingHistoryResponseDto responseDto = convertToHistoryResponseDto(history);

            return ResponseEntity.ok(responseDto);
        } catch (Exception e) {
            log.error("히스토리 조회 실패", e);

            ClothingHistoryResponseDto errorResponse = ClothingHistoryResponseDto.builder()
                    .success(false)
                    .error("히스토리 조회 실패")
                    .detail(e.getMessage())
                    .build();

            return ResponseEntity.internalServerError().body(errorResponse);
        }
    }

    private Map<String, Object> convertToMap(ClothingSelectionRequestDto dto, Integer authenticatedUserId) {
        Map<String, Object> map = new HashMap<>();
        map.put("user_id", authenticatedUserId); // 인증된 사용자 ID 사용
        map.put("session_id", dto.getSessionId());
        map.put("selected_image_index", dto.getSelectedImageIndex());

        return map;
    }

    private ClothingSelectionResponseDto convertToSelectionResponseDto(Map<String, Object> result, ClothingSelectionRequestDto requestDto) {
        ClothingSelectionResponseDto.ClothingSelectionResponseDtoBuilder builder = ClothingSelectionResponseDto.builder()
                .success((Boolean) result.getOrDefault("success", false))
                .message((String) result.get("message"));

        if (result.containsKey("outfit_id")) {
            builder.outfitId((Integer) result.get("outfit_id"));
        }
        if (result.containsKey("selected_image_path")) {
            builder.selectedImagePath((String) result.get("selected_image_path"));
        }

        // 요청 데이터에서 추가 정보 설정
        builder.outfitName(requestDto.getOutfitName())
               .occasion(requestDto.getOccasion())
               .season(requestDto.getSeason())
               .weather(requestDto.getWeather())
               .rating(5) // 기본 평점
               .isSaved(true); // 기본 저장 상태

        return builder.build();
    }

    private ClothingHistoryResponseDto convertToHistoryResponseDto(Map<String, Object> history) {
        ClothingHistoryResponseDto.ClothingHistoryResponseDtoBuilder builder = ClothingHistoryResponseDto.builder()
                .success((Boolean) history.getOrDefault("success", false))
                .count((Integer) history.getOrDefault("count", 0));

        if (history.containsKey("history")) {
            List<Map<String, Object>> historyList = (List<Map<String, Object>>) history.get("history");
            List<ClothingHistoryResponseDto.HistoryItem> historyItems = historyList.stream()
                    .map(this::convertToHistoryItem)
                    .collect(Collectors.toList());
            builder.history(historyItems);
        }

        return builder.build();
    }

    private ClothingHistoryResponseDto.HistoryItem convertToHistoryItem(Map<String, Object> item) {
        return ClothingHistoryResponseDto.HistoryItem.builder()
                .outfitId((Integer) item.get("outfit_id"))
                .outfitName((String) item.get("outfit_name"))
                .sessionId((Integer) item.get("session_id"))
                .occasion((String) item.get("occasion"))
                .season((String) item.get("season"))
                .weather((String) item.get("weather"))
                .rating((Integer) item.get("rating"))
                .isSaved((Boolean) item.get("is_saved"))
                .build();
    }
}