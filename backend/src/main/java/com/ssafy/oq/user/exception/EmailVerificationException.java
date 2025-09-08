package com.ssafy.oq.user.exception;

public class EmailVerificationException extends RuntimeException {
    
    public EmailVerificationException() {
        super("이메일 인증에 실패했습니다.");
    }
    
    public EmailVerificationException(String message) {
        super(message);
    }
    
    public EmailVerificationException(String message, Throwable cause) {
        super(message, cause);
    }
}