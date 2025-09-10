package com.ssafy.oq.user.dto;

import com.ssafy.oq.user.entity.User;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "사용자 정보 수정 요청 DTO")
public class UpdateUserRequestDto {
    
    @Schema(description = "닉네임", example = "홍길동")
    @Size(min = 2, max = 100, message = "닉네임은 2자 이상 100자 이하여야 합니다.")
    private String nickName;
    
    @Schema(description = "실명", example = "홍길동")
    @Size(min = 1, max = 100, message = "이름은 1자 이상 100자 이하여야 합니다.")
    private String name;
    
    @Schema(description = "생년월일", example = "1990-01-01")
    @Past(message = "생년월일은 과거 날짜여야 합니다.")
    private LocalDate birth;
    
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
    
    @Schema(description = "현재 비밀번호 (비밀번호 변경 시 필요)", example = "currentPassword123!")
    @Size(min = 8, max = 100, message = "현재 비밀번호는 8자 이상 100자 이하여야 합니다.")
    private String currentPassword;
    
    @Schema(description = "새 비밀번호", example = "newPassword123!")
    @Size(min = 8, max = 100, message = "새 비밀번호는 8자 이상 100자 이하여야 합니다.")
    @Pattern(regexp = "^(?=.*[a-z])(?=.*\\d)(?=.*[@$!%*?&])[a-zA-Z\\d@$!%*?&]+$", 
             message = "새 비밀번호는 소문자, 숫자, 특수문자를 각각 하나 이상 포함해야 합니다. (대문자 선택사항)")
    private String newPassword;
    
    @Schema(description = "새 비밀번호 확인", example = "newPassword123!")
    private String confirmNewPassword;
}