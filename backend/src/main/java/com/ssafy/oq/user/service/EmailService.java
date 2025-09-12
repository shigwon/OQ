package com.ssafy.oq.user.service;

import com.ssafy.oq.user.entity.EmailVerification;
import com.ssafy.oq.user.exception.EmailVerificationException;
import com.ssafy.oq.user.repository.EmailVerificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
        log.info("이메일 인증 코드 발송 시작: email = {}", email);
        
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
            sendVerificationEmail(email, verificationCode);
            
            log.info("이메일 인증 코드 발송 완료: email = {}", email);
            
        } catch (Exception e) {
            log.error("이메일 인증 코드 발송 실패: email = {}, error = {}", email, e.getMessage(), e);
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
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(toEmail);
        
        String subject;
        String emailContent;
        
        switch (purpose) {
            case FIND_ID:
                subject = String.format("[%s] 아이디 찾기 인증 코드", applicationName);
                emailContent = String.format(
                        "안녕하세요, %s입니다.\n\n" +
                        "아이디 찾기를 위한 이메일 인증 코드를 알려드립니다.\n\n" +
                        "인증 코드: %s\n\n" +
                        "이 인증 코드는 %d분 후에 만료됩니다.\n" +
                        "만료 전에 인증을 완료해주세요.\n\n" +
                        "본인이 요청하지 않은 경우, 이 메일을 무시하시기 바랍니다.\n\n" +
                        "감사합니다.\n" +
                        "%s 팀 드림",
                        applicationName,
                        verificationCode,
                        VERIFICATION_EXPIRY_MINUTES,
                        applicationName
                );
                break;
                
            case RESET_PASSWORD:
                subject = String.format("[%s] 비밀번호 재설정 인증 코드", applicationName);
                emailContent = String.format(
                        "안녕하세요, %s입니다.\n\n" +
                        "비밀번호 재설정을 위한 이메일 인증 코드를 알려드립니다.\n\n" +
                        "인증 코드: %s\n\n" +
                        "이 인증 코드는 %d분 후에 만료됩니다.\n" +
                        "만료 전에 인증을 완료해주세요.\n\n" +
                        "보안을 위해 비밀번호 재설정 후 즉시 로그인하여\n" +
                        "비밀번호를 다시 한 번 확인해주시기 바랍니다.\n\n" +
                        "본인이 요청하지 않은 경우, 계정 보안을 위해\n" +
                        "즉시 비밀번호를 변경해주시기 바랍니다.\n\n" +
                        "감사합니다.\n" +
                        "%s 팀 드림",
                        applicationName,
                        verificationCode,
                        VERIFICATION_EXPIRY_MINUTES,
                        applicationName
                );
                break;
                
            case SIGNUP:
            default:
                subject = String.format("[%s] 이메일 인증 코드", applicationName);
                emailContent = String.format(
                        "안녕하세요, %s입니다.\n\n" +
                        "회원가입을 위한 이메일 인증 코드를 알려드립니다.\n\n" +
                        "인증 코드: %s\n\n" +
                        "이 인증 코드는 %d분 후에 만료됩니다.\n" +
                        "만료 전에 인증을 완료해주세요.\n\n" +
                        "본인이 요청하지 않은 경우, 이 메일을 무시하시기 바랍니다.\n\n" +
                        "감사합니다.\n" +
                        "%s 팀 드림",
                        applicationName,
                        verificationCode,
                        VERIFICATION_EXPIRY_MINUTES,
                        applicationName
                );
                break;
        }
        
        message.setSubject(subject);
        message.setText(emailContent);
        
        try {
            javaMailSender.send(message);
            log.info("이메일 발송 성공: to = {}, purpose = {}", toEmail, purpose);
        } catch (Exception e) {
            log.error("이메일 발송 실패: to = {}, error = {}", toEmail, e.getMessage(), e);
            throw new EmailVerificationException("이메일 발송에 실패했습니다.");
        }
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