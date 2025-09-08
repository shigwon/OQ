package com.ssafy.oq.user.exception;

public class DuplicateUserException extends RuntimeException {
    
    public DuplicateUserException() {
        super("이미 존재하는 사용자입니다.");
    }
    
    public DuplicateUserException(String message) {
        super(message);
    }
    
    public DuplicateUserException(String message, Throwable cause) {
        super(message, cause);
    }
}