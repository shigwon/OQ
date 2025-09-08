package com.ssafy.oq.user.repository;

import com.ssafy.oq.user.entity.EmailVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface EmailVerificationRepository extends JpaRepository<EmailVerification, Long> {
    
    Optional<EmailVerification> findByVerificationCode(String verificationCode);
    
    Optional<EmailVerification> findByEmailAndVerifiedFalse(String email);
    
    void deleteByExpiresAtBefore(LocalDateTime dateTime);
}