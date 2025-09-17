package com.ssafy.oq.user.service;

import com.ssafy.oq.user.entity.EmailVerification;
import com.ssafy.oq.user.exception.EmailVerificationException;
import com.ssafy.oq.user.repository.EmailVerificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class EmailService {
    
    private final EmailVerificationRepository emailVerificationRepository;
    private final JavaMailSender javaMailSender;
    
    @Value("${spring.mail.username}")
    private String fromEmail;
    
    @Value("${app.name:OQ}")
    private String applicationName;
    
    private static final int VERIFICATION_CODE_LENGTH = 6;
    private static final int VERIFICATION_EXPIRY_MINUTES = 30;
    private static final SecureRandom secureRandom = new SecureRandom();
    
    /**
     * 이메일 인증 코드 발송 (이메일 기반)
     */
    @Async
    public void sendVerificationEmailByEmail(String email) {
        sendVerificationEmailWithPurpose(email, EmailPurpose.SIGNUP);
    }

    /**
     * 용도별 이메일 인증 코드 발송
     */
    @Async
    public void sendVerificationEmailWithPurpose(String email, EmailPurpose purpose) {
        log.info("이메일 인증 코드 발송 시작: email = {}, purpose = {}", email, purpose);

        try {
            // 기존 미인증 코드 삭제
            deleteExistingUnverifiedCode(email);

            // 새 인증 코드 생성
            String verificationCode = generateVerificationCode();

            // 이메일 인증 엔티티 생성 및 저장
            EmailVerification emailVerification = EmailVerification.builder()
                    .email(email)
                    .verificationCode(verificationCode)
                    .expiresAt(LocalDateTime.now().plusMinutes(VERIFICATION_EXPIRY_MINUTES))
                    .verified(false)
                    .build();

            emailVerificationRepository.save(emailVerification);

            // 이메일 발송
            sendVerificationEmail(email, verificationCode, purpose);

            log.info("이메일 인증 코드 발송 완료: email = {}, purpose = {}", email, purpose);

        } catch (Exception e) {
            log.error("이메일 인증 코드 발송 실패: email = {}, error = {}", email, e.getMessage(), e);

            // 이메일 형식 오류인 경우 더 명확한 메시지 제공
            if (e.getMessage() != null && e.getMessage().contains("not a valid RFC 5321 address")) {
                throw new EmailVerificationException("올바른 이메일 주소를 입력해주세요.");
            }

            throw new EmailVerificationException("이메일 발송에 실패했습니다. 잠시 후 다시 시도해주세요.");
        }
    }
    
    /**
     * 인증 코드로 이메일 인증 처리
     */
    public String verifyEmailByCode(String verificationCode) {
        log.info("이메일 인증 코드 검증 시작: code = {}", verificationCode);
        
        // 인증 코드로 EmailVerification 조회
        EmailVerification emailVerification = emailVerificationRepository
                .findByVerificationCode(verificationCode)
                .orElseThrow(() -> new EmailVerificationException("유효하지 않은 인증 코드입니다."));
        
        // 만료 시간 검증
        if (emailVerification.isExpired()) {
            emailVerificationRepository.delete(emailVerification);
            throw new EmailVerificationException("인증 코드가 만료되었습니다. 새로운 인증 코드를 요청해주세요.");
        }
        
        // 이미 인증된 코드 검증
        if (emailVerification.getVerified()) {
            throw new EmailVerificationException("이미 사용된 인증 코드입니다.");
        }
        
        // 인증 처리
        emailVerification.setVerified(true);
        emailVerificationRepository.save(emailVerification);
        
        log.info("이메일 인증 코드 검증 완료: email = {}", emailVerification.getEmail());
        
        return emailVerification.getEmail();
    }
    
    /**
     * 이메일별 미인증 코드 재발송
     */
    @Async
    public void resendVerificationCode(String email) {
        log.info("이메일 인증 코드 재발송: email = {}", email);
        
        // 기존 미인증 코드가 있는지 확인
        Optional<EmailVerification> existingVerification = 
                emailVerificationRepository.findByEmailAndVerifiedFalse(email);
        
        if (existingVerification.isPresent()) {
            EmailVerification verification = existingVerification.get();
            
            // 만료되지 않은 코드가 있으면 재발송
            if (!verification.isExpired()) {
                sendVerificationEmail(email, verification.getVerificationCode());
                log.info("기존 인증 코드 재발송 완료: email = {}", email);
                return;
            } else {
                // 만료된 코드 삭제
                emailVerificationRepository.delete(verification);
            }
        }
        
        // 새로운 인증 코드 발송
        sendVerificationEmailByEmail(email);
    }
    
    /**
     * 인증 코드 검증 (이메일 반환 없이)
     */
    @Transactional(readOnly = true)
    public boolean isValidVerificationCode(String verificationCode) {
        try {
            EmailVerification emailVerification = emailVerificationRepository
                    .findByVerificationCode(verificationCode)
                    .orElse(null);

            return emailVerification != null &&
                   !emailVerification.isExpired() &&
                   !emailVerification.getVerified();

        } catch (Exception e) {
            log.warn("인증 코드 검증 중 오류 발생: code = {}, error = {}", verificationCode, e.getMessage());
            return false;
        }
    }

    /**
     * 인증된 코드의 이메일 주소 반환 (재사용용)
     */
    @Transactional(readOnly = true)
    public String getEmailByVerifiedCode(String verificationCode) {
        log.info("인증된 코드의 이메일 조회: code = {}", verificationCode);

        EmailVerification emailVerification = emailVerificationRepository
                .findByVerificationCode(verificationCode)
                .orElseThrow(() -> new EmailVerificationException("유효하지 않은 인증 코드입니다."));

        // 만료 시간 검증
        if (emailVerification.isExpired()) {
            throw new EmailVerificationException("인증 코드가 만료되었습니다.");
        }

        // 인증된 코드인지 확인
        if (!emailVerification.getVerified()) {
            throw new EmailVerificationException("아직 인증되지 않은 코드입니다.");
        }

        return emailVerification.getEmail();
    }
    
    /**
     * 만료된 인증 코드 정리 (스케줄링)
     */
    @Transactional
    public void cleanupExpiredVerificationCodes() {
        log.info("만료된 인증 코드 정리 시작");
        
        try {
            emailVerificationRepository.deleteByExpiresAtBefore(LocalDateTime.now());
            log.info("만료된 인증 코드 정리 완료");
        } catch (Exception e) {
            log.error("만료된 인증 코드 정리 중 오류 발생: error = {}", e.getMessage(), e);
        }
    }
    
    /**
     * 6자리 숫자 인증 코드 생성
     */
    private String generateVerificationCode() {
        StringBuilder code = new StringBuilder();
        for (int i = 0; i < VERIFICATION_CODE_LENGTH; i++) {
            code.append(secureRandom.nextInt(10));
        }
        return code.toString();
    }
    
    /**
     * 이메일 발송 (용도별로 다른 내용)
     */
    private void sendVerificationEmail(String toEmail, String verificationCode) {
        sendVerificationEmail(toEmail, verificationCode, EmailPurpose.SIGNUP);
    }
    
    /**
     * 이메일 발송 (용도 지정)
     */
    public void sendVerificationEmail(String toEmail, String verificationCode, EmailPurpose purpose) {
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(toEmail);

            String subject;
            String title;
            String description;
            String footerMessage;

            switch (purpose) {
                case FIND_ID:
                    subject = String.format("[%s] 아이디 찾기 인증 코드", applicationName);
                    title = "아이디 찾기 인증 코드";
                    description = "아이디 찾기를 위한 이메일 인증 코드를 알려드립니다.";
                    footerMessage = "본인이 요청하지 않은 경우, 이 메일을 무시하시기 바랍니다.";
                    break;

                case RESET_PASSWORD:
                    subject = String.format("[%s] 비밀번호 재설정 인증 코드", applicationName);
                    title = "비밀번호 재설정 인증 코드";
                    description = "비밀번호 재설정을 위한 이메일 인증 코드를 알려드립니다.";
                    footerMessage = "본인이 요청하지 않은 경우, 계정 보안을 위해 즉시 비밀번호를 변경해주시기 바랍니다.";
                    break;

                case SIGNUP:
                default:
                    subject = String.format("[%s] 회원가입 인증 코드", applicationName);
                    title = "회원가입 인증 코드";
                    description = "회원가입을 위한 이메일 인증 코드를 알려드립니다.";
                    footerMessage = "본인이 요청하지 않은 경우, 이 메일을 무시하시기 바랍니다.";
                    break;
            }

            String htmlContent = createHtmlEmailTemplate(title, description, verificationCode, footerMessage);

            helper.setSubject(subject);
            helper.setText(htmlContent, true);

            javaMailSender.send(mimeMessage);
            log.info("HTML 이메일 발송 성공: to = {}, purpose = {}", toEmail, purpose);

        } catch (MessagingException e) {
            log.error("HTML 이메일 발송 실패: to = {}, error = {}", toEmail, e.getMessage(), e);
            throw new EmailVerificationException("이메일 발송에 실패했습니다.");
        }
    }

    /**
     * HTML 이메일 템플릿 생성
     */
    private String createHtmlEmailTemplate(String title, String description, String verificationCode, String footerMessage) {
        return String.format("""
            <div style="margin: auto; max-width: 600px; padding-top: 50px;">
                <!-- Email Header : BEGIN -->
                <table align="center" cellspacing="0" cellpadding="0" border="0" width="100%%" style="background: #3E302A; border-radius: 3px 3px 0 0; max-width: 600px;">
                    <tbody><tr><td style="background: #3E302A; border-radius: 3px 3px 0 0; padding: 20px 0 10px 0; text-align: center;">
                            <div style="color: #FFFFFF; font-family: 'Arial', sans-serif; font-size: 24px; font-weight: bold;">
                                %s
                            </div>
                        </td></tr>
                </tbody></table>
                <!-- Email Header : END -->

                <!-- Email Body : BEGIN -->
                <table align="center" cellspacing="0" cellpadding="0" border="0" width="100%%" style="border: 0px; border-bottom: 1px solid #D6D6D6; max-width: 600px;">
                    <tbody><tr><td style="background-color: #FFF; color: #444; font-family: 'Arial', 'Helvetica Neue', Roboto, Arial, sans-serif; font-size: 14px; line-height: 140%%; padding: 25px 35px;">
                        <h1 style="font-size: 20px; font-weight: bold; line-height: 1.3; margin: 0 0 15px 0;">
                            %s
                        </h1>
                        <p style="margin: 0 0 15px 0; padding: 0 0 0 0;">
                            안녕하세요, %s입니다.
                        </p>
                        <p style="margin: 0 0 15px 0; padding: 0;">
                            %s
                        </p>
                        <p style="margin: 0; padding: 0;">
                            아래 인증 코드를 입력하여 본인 확인을 완료해주세요.
                        </p>
                    </td></tr>
                    <tr><td style="background-color: #FFF; color: #444; font-family: 'Arial', 'Helvetica Neue', Roboto, Arial, sans-serif; font-size: 14px; line-height: 140%%; padding: 25px 35px; padding-top: 0; text-align: center;">
                        <div style="font-weight: bold; padding-bottom: 15px; color: #3E302A;">
                            인증 코드
                        </div>
                        <div style="color: #3E302A; font-size: 36px; font-weight: bold; padding-bottom: 15px; background-color: #F5F5F5; border-radius: 8px; padding: 20px; margin: 10px 0;">
                            %s
                        </div>
                        <div style="color: #666;">
                            이 코드는 전송 후 %d분이 경과하면 만료됩니다.
                        </div>
                    </td></tr>
                    <tr><td style="background-color: #FFF; border-top: 1px solid #E0E0E0; color: #777; font-family: 'Arial', 'Helvetica Neue', Roboto, Arial, sans-serif; font-size: 14px; line-height: 140%%; padding: 25px 35px;">
                        <p style="margin: 0; padding: 0;">
                            %s
                        </p>
                    </td></tr>
                </tbody></table>
                <!-- Email Body : END -->

                <!-- Email Footer : BEGIN -->
                <table align="center" cellspacing="0" cellpadding="0" border="0" width="100%%" style="max-width: 600px;">
                    <tbody><tr><td style="color: #777; font-family: 'Arial', 'Helvetica Neue', Roboto, Arial, sans-serif; font-size: 12px; line-height: 16px; padding: 20px 30px; text-align: center;">
                        이 메시지는 %s에서 자동으로 발송된 메일입니다. 회신하지 마시기 바랍니다.
                    </td></tr>
                </tbody></table>
                <!-- Email Footer : END -->
            </div>
            """,
            applicationName,  // 헤더 제목
            title,           // 메인 제목
            applicationName, // 인사말
            description,     // 설명
            verificationCode, // 인증 코드
            VERIFICATION_EXPIRY_MINUTES, // 만료 시간
            footerMessage,   // 푸터 메시지
            applicationName  // 하단 회사명
        );
    }
    
    /**
     * 이메일 용도 열거형
     */
    public enum EmailPurpose {
        SIGNUP,
        FIND_ID,
        RESET_PASSWORD
    }
    
    /**
     * 기존 미인증 코드 삭제
     */
    private void deleteExistingUnverifiedCode(String email) {
        Optional<EmailVerification> existingVerification = 
                emailVerificationRepository.findByEmailAndVerifiedFalse(email);
        
        existingVerification.ifPresent(verification -> {
            emailVerificationRepository.delete(verification);
            log.debug("기존 미인증 코드 삭제 완료: email = {}", email);
        });
    }
}