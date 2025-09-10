package com.ssafy.oq.user.exception;

public class InvalidPasswordException extends RuntimeException {
    
    public InvalidPasswordException() {
        super("비밀번호가 일치하지 않습니다.");
    }
    
    public InvalidPasswordException(String message) {
        super(message);
    }
    
    public InvalidPasswordException(String message, Throwable cause) {
        super(message, cause);
    }
}