package com.ssafy.oq.style.exception;

public class StyleException extends RuntimeException {
    
    public StyleException(String message) {
        super(message);
    }
    
    public StyleException(String message, Throwable cause) {
        super(message, cause);
    }
    
    public static class StyleCategoryNotFoundException extends StyleException {
        public StyleCategoryNotFoundException(String message) {
            super(message);
        }
    }
    
    public static class StylePreferenceAlreadyExistsException extends StyleException {
        public StylePreferenceAlreadyExistsException(String message) {
            super(message);
        }
    }
    
    public static class StylePreferenceLimitExceededException extends StyleException {
        public StylePreferenceLimitExceededException(String message) {
            super(message);
        }
    }
    
    public static class StylePreferenceNotFoundException extends StyleException {
        public StylePreferenceNotFoundException(String message) {
            super(message);
        }
    }
}