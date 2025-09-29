package com.ssafy.oq.user.repository;

import com.ssafy.oq.user.entity.EmailVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface EmailVerificationRepository extends JpaRepository<EmailVerification, Long> {

    Optional<EmailVerification> findByVerificationCode(String verificationCode);

    List<EmailVerification> findByEmailAndVerifiedFalse(String email);

    @Modifying
    @Query("DELETE FROM EmailVerification e WHERE e.email = :email AND e.verified = false")
    void deleteByEmailAndVerifiedFalse(@Param("email") String email);

    void deleteByExpiresAtBefore(LocalDateTime dateTime);
}