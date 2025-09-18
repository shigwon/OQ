package com.ssafy.oq.ai.controller;

import com.ssafy.oq.ai.service.ClothingSelectionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/clothing")
@RequiredArgsConstructor
@Slf4j
public class ClothingSelectionController {

    private final ClothingSelectionService clothingSelectionService;

    @PostMapping("/select")
    public ResponseEntity<Map<String, Object>> selectClothing(@RequestBody Map<String, Object> selectionData) {
        log.info("의류 선택 요청: {}", selectionData);

        try {
            Map<String, Object> result = clothingSelectionService.saveSelectedClothing(selectionData);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("의류 선택 저장 실패", e);
            return ResponseEntity.internalServerError()
                    .body(Map.of(
                            "success", false,
                            "error", "선택 저장 실패",
                            "detail", e.getMessage()
                    ));
        }
    }

    @GetMapping("/history/{userId}")
    public ResponseEntity<Map<String, Object>> getClothingHistory(@PathVariable Integer userId) {
        log.info("의류 선택 히스토리 조회: {}", userId);

        try {
            Map<String, Object> history = clothingSelectionService.getClothingHistory(userId);
            return ResponseEntity.ok(history);
        } catch (Exception e) {
            log.error("히스토리 조회 실패", e);
            return ResponseEntity.internalServerError()
                    .body(Map.of(
                            "success", false,
                            "error", "히스토리 조회 실패",
                            "detail", e.getMessage()
                    ));
        }
    }
}