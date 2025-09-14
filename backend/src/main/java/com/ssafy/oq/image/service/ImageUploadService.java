package com.ssafy.oq.image.service;

import com.ssafy.oq.image.util.ImageSecurityValidator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.*;

import java.io.IOException;
import java.net.URL;
import java.time.Duration;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class ImageUploadService {

    private final S3Client s3Client;
    private final ImageSecurityValidator imageSecurityValidator;

    @Value("${aws.s3.bucket-name}")
    private String bucketName;

    @Value("${aws.s3.model-img-folder}")
    private String modelImgFolder;
    
    public enum ImageType {
        MODEL("model-images/"),
        PROFILE("profile-images/"),
        CHAT("chat-images/"),
        COMMUNITY("community-images/"),
        CLOSET("closet-images/");

        private final String folder;

        ImageType(String folder) {
            this.folder = folder;
        }

        public String getFolder() {
            return folder;
        }
    }

    /**
     * 범용 이미지 업로드 메서드
     */
    public String uploadImage(MultipartFile file, Integer userId, ImageType imageType) {
        // 강화된 보안 검증
        imageSecurityValidator.validateImage(file);
        
        String fileName = generateUniqueFileName(file.getOriginalFilename(), userId, imageType);
        String key = imageType.getFolder() + fileName;
        
        try {
            PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(key)
                    .contentType(file.getContentType())
                    .contentLength(file.getSize())
                    .build();

            s3Client.putObject(putObjectRequest, 
                RequestBody.fromInputStream(file.getInputStream(), file.getSize()));
            
            log.info("Successfully uploaded {} image for userId: {}, key: {}", imageType, userId, key);
            return getFileUrl(key);
            
        } catch (S3Exception e) {
            log.error("Failed to upload image to S3", e);
            throw new RuntimeException("Failed to upload image to S3", e);
        } catch (IOException e) {
            log.error("Failed to read image file", e);
            throw new RuntimeException("Failed to read image file", e);
        }
    }

    public String uploadModelImage(MultipartFile file, Integer userId) {
        return uploadImage(file, userId, ImageType.MODEL);
    }
    
    public String uploadProfileImage(MultipartFile file, Integer userId) {
        return uploadImage(file, userId, ImageType.PROFILE);
    }
    
    public String uploadChatImage(MultipartFile file, Integer userId) {
        return uploadImage(file, userId, ImageType.CHAT);
    }
    
    public String uploadCommunityImage(MultipartFile file, Integer userId) {
        return uploadImage(file, userId, ImageType.COMMUNITY);
    }

    public String uploadClosetImage(MultipartFile file, Integer userId) {
        return uploadImage(file, userId, ImageType.CLOSET);
    }

    public void deleteModelImage(String imageUrl) {
        if (imageUrl == null || imageUrl.isEmpty()) {
            return;
        }
        
        try {
            String key = extractKeyFromUrl(imageUrl);
            if (key == null || key.isEmpty()) {
                log.warn("Cannot extract key from URL: {}", imageUrl);
                return;
            }
            
            DeleteObjectRequest deleteObjectRequest = DeleteObjectRequest.builder()
                    .bucket(bucketName)
                    .key(key)
                    .build();
            
            s3Client.deleteObject(deleteObjectRequest);
            log.info("Successfully deleted image with key: {}", key);
            
        } catch (S3Exception e) {
            log.error("Failed to delete image from S3", e);
            throw new RuntimeException("Failed to delete image from S3", e);
        }
    }

    public String createPublicAccessibleUrl(String imageUrl) {
        // 임시로 원본 URL을 그대로 반환
        // 나중에 CloudFront나 다른 방법으로 개선 가능
        return imageUrl;
    }


    private String generateUniqueFileName(String originalFileName, Integer userId, ImageType imageType) {
        String extension = "";
        if (originalFileName != null && originalFileName.contains(".")) {
            extension = originalFileName.substring(originalFileName.lastIndexOf("."));
        }
        
        String timestamp = String.valueOf(System.currentTimeMillis());
        return String.format("%s_user-%d_%s_%s%s", 
                imageType.name().toLowerCase(), 
                userId, 
                timestamp,
                UUID.randomUUID().toString().substring(0, 8), 
                extension);
    }

    private String getFileUrl(String key) {
        return String.format("https://%s.s3.%s.amazonaws.com/%s", 
                bucketName, 
                s3Client.serviceClientConfiguration().region().id(), 
                key);
    }

    private String extractKeyFromUrl(String imageUrl) {
        try {
            // URL에서 S3 키를 추출
            if (!imageUrl.contains("amazonaws.com/")) {
                log.warn("Not a valid S3 URL: {}", imageUrl);
                return null;
            }
            
            // amazonaws.com/ 이후의 부분을 키로 사용
            int keyStart = imageUrl.indexOf("amazonaws.com/") + "amazonaws.com/".length();
            if (keyStart >= imageUrl.length()) {
                return null;
            }
            
            return imageUrl.substring(keyStart);
        } catch (Exception e) {
            log.error("Failed to extract key from URL: {}", imageUrl, e);
            return null;
        }
    }
}