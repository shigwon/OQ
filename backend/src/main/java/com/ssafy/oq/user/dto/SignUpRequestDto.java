package com.ssafy.oq.user.dto;

import com.ssafy.oq.user.entity.User;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "사용자 회원가입 요청 DTO")
public class SignUpRequestDto {
    
    @Schema(description = "로그인 ID", example = "user123", required = true)
    @NotBlank(message = "로그인 ID는 필수 입력값입니다.")
    @Size(min = 4, max = 50, message = "로그인 ID는 4자 이상 50자 이하여야 합니다.")
    @Pattern(regexp = "^[a-zA-Z0-9_]+$", message = "로그인 ID는 영문, 숫자, 언더스코어만 사용 가능합니다.")
    private String loginId;
    
    @Schema(description = "비밀번호", example = "password123!", required = true)
    @NotBlank(message = "비밀번호는 필수 입력값입니다.")
    @Size(min = 8, max = 100, message = "비밀번호는 8자 이상 100자 이하여야 합니다.")
    @Pattern(regexp = "^(?=.*[a-z])(?=.*\\d)(?=.*[@$!%*?&])[a-zA-Z\\d@$!%*?&]+$", 
             message = "비밀번호는 소문자, 숫자, 특수문자를 각각 하나 이상 포함해야 합니다. (대문자 선택사항)")
    private String password;
    
    @Schema(description = "비밀번호 확인", example = "password123!", required = true)
    @NotBlank(message = "비밀번호 확인은 필수 입력값입니다.")
    private String passwordConfirm;
    
    @Schema(description = "닉네임", example = "홍길동", required = true)
    @NotBlank(message = "닉네임은 필수 입력값입니다.")
    @Size(min = 2, max = 100, message = "닉네임은 2자 이상 100자 이하여야 합니다.")
    private String nickName;
    
    @Schema(description = "실명", example = "홍길동", required = true)
    @NotBlank(message = "이름은 필수 입력값입니다.")
    @Size(min = 1, max = 100, message = "이름은 1자 이상 100자 이하여야 합니다.")
    private String name;
    
    @Schema(description = "생년월일", example = "1990-01-01")
    @Past(message = "생년월일은 과거 날짜여야 합니다.")
    private LocalDate birth;
    
    @Schema(description = "이메일", example = "user@example.com", required = true)
    @NotBlank(message = "이메일은 필수 입력값입니다.")
    @Email(message = "올바른 이메일 형식이어야 합니다.")
    @Size(max = 255, message = "이메일은 255자 이하여야 합니다.")
    private String email;
    
    @Schema(description = "전화번호", example = "010-1234-5678")
    @Pattern(regexp = "^01[0-9]-\\d{3,4}-\\d{4}$", message = "올바른 전화번호 형식이어야 합니다. (예: 010-1234-5678)")
    @Size(max = 20, message = "전화번호는 20자 이하여야 합니다.")
    private String phone;
    
    @Schema(description = "주소", example = "서울특별시 강남구")
    @Size(max = 255, message = "주소는 255자 이하여야 합니다.")
    private String address;
    
    @Schema(description = "성별", example = "MALE", allowableValues = {"MALE", "FEMALE", "OTHER"})
    private User.Gender gender;
    
    @Schema(description = "모델 이미지 URL", example = "https://example.com/model.png")
    @Size(max = 500, message = "모델 이미지 URL은 500자 이하여야 합니다.")
    private String modelImg;
}