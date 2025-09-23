package com.ssafy.oq.community.controller;

import com.ssafy.oq.community.service.CommunityImageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/community/images")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Community Image", description = "커뮤니티 이미지 업로드 API")
public class CommunityImageController {

    private final CommunityImageService communityImageService;

    @Operation(summary = "게시글 이미지 업로드", description = "게시글에 첨부할 이미지를 업로드합니다.")
    @PostMapping("/post")
    public ResponseEntity<Map<String, String>> uploadPostImage(@RequestParam("file") MultipartFile file) {
        try {
            String imageUrl = communityImageService.uploadImage(file, "community/posts");
            
            Map<String, String> response = new HashMap<>();
            response.put("imageUrl", imageUrl);
            response.put("message", "이미지 업로드 성공");
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("게시글 이미지 업로드 실패", e);
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @Operation(summary = "댓글 이미지 업로드", description = "댓글에 첨부할 이미지를 업로드합니다.")
    @PostMapping("/comment")
    public ResponseEntity<Map<String, String>> uploadCommentImage(@RequestParam("file") MultipartFile file) {
        try {
            String imageUrl = communityImageService.uploadImage(file, "community/comments");
            
            Map<String, String> response = new HashMap<>();
            response.put("imageUrl", imageUrl);
            response.put("message", "이미지 업로드 성공");
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("댓글 이미지 업로드 실패", e);
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @Operation(summary = "이미지 삭제", description = "업로드된 이미지를 삭제합니다.")
    @DeleteMapping
    public ResponseEntity<Map<String, String>> deleteImage(@RequestParam("imageUrl") String imageUrl) {
        try {
            communityImageService.deleteImage(imageUrl);
            
            Map<String, String> response = new HashMap<>();
            response.put("message", "이미지 삭제 성공");
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("이미지 삭제 실패", e);
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }
}