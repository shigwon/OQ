package com.ssafy.oq.user.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.ssafy.oq.user.entity.User;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "사용자 정보 응답 DTO")
public class UserResponseDto {
    
    @Schema(description = "사용자 ID", example = "1")
    private Integer userId;
    
    @Schema(description = "로그인 ID", example = "user123")
    private String loginId;
    
    @Schema(description = "닉네임", example = "홍길동")
    private String nickName;
    
    @Schema(description = "실명", example = "홍길동")
    private String name;
    
    @Schema(description = "생년월일", example = "1990-01-01")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate birth;
    
    @Schema(description = "이메일", example = "user@example.com")
    private String email;
    
    @Schema(description = "전화번호", example = "010-1234-5678")
    private String phone;
    
    @Schema(description = "주소", example = "서울특별시 강남구")
    private String address;
    
    @Schema(description = "성별", example = "MALE")
    private String gender;
    
    @Schema(description = "사용자 역할", example = "user")
    private String role;
    
    @Schema(description = "모델 이미지 URL", example = "https://example.com/model.png")
    private String modelImg;
    
    @Schema(description = "이메일 인증 여부", example = "true")
    private Boolean emailVerified;
    
    @Schema(description = "생성일시", example = "2024-01-01T10:00:00")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;
    
    @Schema(description = "수정일시", example = "2024-01-01T10:00:00")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;
    
    // Entity를 DTO로 변환하는 정적 메서드
    public static UserResponseDto fromEntity(User user) {
        return UserResponseDto.builder()
                .userId(user.getUserId())
                .loginId(user.getLoginId())
                .nickName(user.getNickName())
                .name(user.getName())
                .birth(user.getBirth())
                .email(user.getEmail())
                .phone(user.getPhone())
                .address(user.getAddress())
                .gender(user.getGender() != null ? user.getGender().name() : null)
                .role(user.getRole() != null ? user.getRole().name() : null)
                .modelImg(user.getModelImg())
                .emailVerified(user.getEmailVerified())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }
}