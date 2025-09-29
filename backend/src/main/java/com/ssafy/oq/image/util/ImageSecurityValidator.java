package com.ssafy.oq.image.util;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

@Slf4j
@Component
public class ImageSecurityValidator {

    private static final Set<String> ALLOWED_EXTENSIONS = new HashSet<>(Arrays.asList(
            "jpg", "jpeg", "png"
    ));

    private static final Set<String> ALLOWED_MIME_TYPES = new HashSet<>(Arrays.asList(
            "image/jpeg", "image/jpg", "image/png"
    ));

    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    private static final int MAX_WIDTH = 4000;
    private static final int MAX_HEIGHT = 4000;
    private static final int MIN_WIDTH = 100;
    private static final int MIN_HEIGHT = 100;

    public void validateImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("파일이 없거나 비어있습니다.");
        }

        // 파일 크기 검증
        validateFileSize(file);

        // MIME 타입 검증
        validateMimeType(file);

        // 파일 확장자 검증
        validateFileExtension(file);

        // 실제 이미지 내용 검증
        validateImageContent(file);

        // 악성 코드 패턴 검사
        validateForMaliciousContent(file);
    }

    private void validateFileSize(MultipartFile file) {
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    String.format("파일 크기는 %dMB를 초과할 수 없습니다.", MAX_FILE_SIZE / (1024 * 1024))
            );
        }
    }

    private void validateMimeType(MultipartFile file) {
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_MIME_TYPES.contains(contentType.toLowerCase())) {
            throw new IllegalArgumentException("허용되지 않는 파일 형식입니다. JPEG, PNG만 가능합니다.");
        }
    }

    private void validateFileExtension(MultipartFile file) {
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || !originalFilename.contains(".")) {
            throw new IllegalArgumentException("파일 확장자가 없습니다.");
        }

        String extension = originalFilename.substring(originalFilename.lastIndexOf(".") + 1).toLowerCase();
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException("허용되지 않는 파일 확장자입니다: " + extension);
        }
    }

    private void validateImageContent(MultipartFile file) {
        try {
            BufferedImage image = ImageIO.read(file.getInputStream());
            
            if (image == null) {
                throw new IllegalArgumentException("유효한 이미지 파일이 아닙니다.");
            }

            int width = image.getWidth();
            int height = image.getHeight();

            if (width > MAX_WIDTH || height > MAX_HEIGHT) {
                throw new IllegalArgumentException(
                        String.format("이미지 크기는 %dx%d 픽셀을 초과할 수 없습니다.", MAX_WIDTH, MAX_HEIGHT)
                );
            }

            if (width < MIN_WIDTH || height < MIN_HEIGHT) {
                throw new IllegalArgumentException(
                        String.format("이미지 크기는 최소 %dx%d 픽셀 이상이어야 합니다.", MIN_WIDTH, MIN_HEIGHT)
                );
            }

            log.debug("Image validation passed - dimensions: {}x{}", width, height);
            
        } catch (IOException e) {
            log.error("Failed to read image file", e);
            throw new IllegalArgumentException("이미지 파일을 읽을 수 없습니다.");
        }
    }

    private void validateForMaliciousContent(MultipartFile file) {
        try {
            byte[] fileContent = file.getBytes();
            
            // 이미지 헤더 확인 (더 정확한 검증)
            if (fileContent.length < 10) {
                throw new IllegalArgumentException("파일이 너무 작습니다.");
            }
            
            // JPEG, PNG 파일 시그니처 확인
            boolean isValidImage = false;
            
            // JPEG 시그니처 확인 (FF D8 FF)
            if (fileContent.length >= 3 && 
                (fileContent[0] & 0xFF) == 0xFF && 
                (fileContent[1] & 0xFF) == 0xD8 && 
                (fileContent[2] & 0xFF) == 0xFF) {
                isValidImage = true;
            }
            
            // PNG 시그니처 확인 (89 50 4E 47 0D 0A 1A 0A)
            if (fileContent.length >= 8 &&
                (fileContent[0] & 0xFF) == 0x89 && 
                (fileContent[1] & 0xFF) == 0x50 && 
                (fileContent[2] & 0xFF) == 0x4E && 
                (fileContent[3] & 0xFF) == 0x47 &&
                (fileContent[4] & 0xFF) == 0x0D && 
                (fileContent[5] & 0xFF) == 0x0A && 
                (fileContent[6] & 0xFF) == 0x1A && 
                (fileContent[7] & 0xFF) == 0x0A) {
                isValidImage = true;
            }
            
            if (!isValidImage) {
                log.warn("Invalid image file signature detected");
                throw new IllegalArgumentException("유효하지 않은 이미지 파일입니다.");
            }
            
            // 파일 끝부분에서만 텍스트 패턴 검사 (메타데이터 영역)
            int checkLength = Math.min(fileContent.length, 500);
            int startPos = Math.max(0, fileContent.length - checkLength);
            String endContentString = new String(fileContent, startPos, checkLength);
            
            // 명확한 웹 스크립트 패턴만 검사
            String[] dangerousPatterns = {
                    "<?php", "<script>", "javascript:", "eval(", "<iframe"
            };
            
            for (String pattern : dangerousPatterns) {
                if (endContentString.toLowerCase().contains(pattern)) {
                    log.warn("Potentially dangerous script content detected in uploaded file");
                    throw new IllegalArgumentException("스크립트 콘텐츠가 감지되었습니다.");
                }
            }
            
            log.debug("Image security validation passed");
            
        } catch (IOException e) {
            log.error("Failed to check for malicious content", e);
            throw new IllegalArgumentException("파일 보안 검사를 수행할 수 없습니다.");
        }
    }

    public String generateFileHash(MultipartFile file) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest(file.getBytes());
            
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            
            return hexString.toString();
        } catch (NoSuchAlgorithmException | IOException e) {
            log.error("Failed to generate file hash", e);
            return null;
        }
    }
}