package com.ssafy.oq.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FindIdResponseDto {
    
    private String loginId;
    private LocalDateTime createdAt;
    private String maskedLoginId;
    
    public static FindIdResponseDto of(String loginId, LocalDateTime createdAt) {
        String masked = maskLoginId(loginId);
        return FindIdResponseDto.builder()
                .loginId(loginId)
                .createdAt(createdAt)
                .maskedLoginId(masked)
                .build();
    }
    
    private static String maskLoginId(String loginId) {
        if (loginId == null || loginId.length() <= 3) {
            return loginId;
        }
        
        int length = loginId.length();
        int visibleLength = Math.min(3, length / 2);
        String visible = loginId.substring(0, visibleLength);
        String masked = "*".repeat(length - visibleLength);
        
        return visible + masked;
    }
}