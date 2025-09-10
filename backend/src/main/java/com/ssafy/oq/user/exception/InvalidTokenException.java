package com.ssafy.oq.user.exception;

public class InvalidTokenException extends RuntimeException {
    
    public InvalidTokenException() {
        super("유효하지 않은 토큰입니다.");
    }
    
    public InvalidTokenException(String message) {
        super(message);
    }
    
    public InvalidTokenException(String message, Throwable cause) {
        super(message, cause);
    }
}