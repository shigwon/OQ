package com.ssafy.oq.user.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "사용자 로그인 요청 DTO")
public class LoginRequestDto {
    
    @Schema(description = "로그인 ID", example = "user123", required = true)
    @NotBlank(message = "로그인 ID는 필수 입력값입니다.")
    @Size(min = 4, max = 50, message = "로그인 ID는 4자 이상 50자 이하여야 합니다.")
    private String loginId;
    
    @Schema(description = "비밀번호", example = "password123!", required = true)
    @NotBlank(message = "비밀번호는 필수 입력값입니다.")
    @Size(min = 8, max = 100, message = "비밀번호는 8자 이상 100자 이하여야 합니다.")
    private String password;
}