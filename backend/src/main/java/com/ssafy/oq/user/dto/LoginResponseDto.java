package com.ssafy.oq.user.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "사용자 로그인 응답 DTO")
public class LoginResponseDto {
    
    @Schema(description = "액세스 토큰", example = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...")
    private String accessToken;
    
    @Schema(description = "리프레시 토큰", example = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...")
    private String refreshToken;
    
    @Schema(description = "토큰 타입", example = "Bearer")
    @Builder.Default
    private String tokenType = "Bearer";
    
    @Schema(description = "액세스 토큰 만료 시간 (초)", example = "3600")
    private Long accessTokenExpiresIn;
    
    @Schema(description = "리프레시 토큰 만료 시간 (초)", example = "604800")
    private Long refreshTokenExpiresIn;
    
    @Schema(description = "사용자 정보")
    private UserResponseDto user;
}