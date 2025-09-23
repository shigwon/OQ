package com.ssafy.oq.community.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
@Slf4j
@RequiredArgsConstructor
public class CommunityImageService {

    private final S3Client s3Client;

    @Value("${aws.s3.bucket-name:your-clothing-images-bucket}")
    private String bucketName;

    private static final List<String> ALLOWED_EXTENSIONS = Arrays.asList("jpg", "jpeg", "png", "gif", "webp");
    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

    public String uploadImage(MultipartFile file, String folder) {
        validateFile(file);
        
        String fileName = generateFileName(file.getOriginalFilename(), folder);
        String contentType = file.getContentType();
        
        try {
            PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(fileName)
                    .contentType(contentType)
                    .build();

            s3Client.putObject(putObjectRequest, RequestBody.fromBytes(file.getBytes()));
            
            String imageUrl = String.format("https://%s.s3.amazonaws.com/%s", bucketName, fileName);
            log.info("이미지 업로드 성공: {}", imageUrl);
            
            return imageUrl;
            
        } catch (IOException e) {
            log.error("이미지 업로드 실패: {}", fileName, e);
            throw new RuntimeException("이미지 업로드에 실패했습니다: " + e.getMessage());
        }
    }

    public void deleteImage(String imageUrl) {
        if (imageUrl == null || imageUrl.isEmpty()) {
            return;
        }
        
        try {
            String fileName = extractFileNameFromUrl(imageUrl);
            if (fileName != null) {
                DeleteObjectRequest deleteObjectRequest = DeleteObjectRequest.builder()
                        .bucket(bucketName)
                        .key(fileName)
                        .build();
                
                s3Client.deleteObject(deleteObjectRequest);
                log.info("이미지 삭제 성공: {}", imageUrl);
            }
        } catch (Exception e) {
            log.error("이미지 삭제 실패: {}", imageUrl, e);
        }
    }

    private void validateFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("파일이 비어있습니다.");
        }
        
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("파일 크기가 10MB를 초과합니다.");
        }
        
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null) {
            throw new IllegalArgumentException("파일명이 없습니다.");
        }
        
        String extension = getFileExtension(originalFilename).toLowerCase();
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException("지원하지 않는 파일 형식입니다. (jpg, jpeg, png, gif, webp만 지원)");
        }
    }

    private String generateFileName(String originalFilename, String folder) {
        String extension = getFileExtension(originalFilename);
        String uuid = UUID.randomUUID().toString();
        return String.format("%s/%s_%d.%s", folder, uuid, System.currentTimeMillis(), extension);
    }

    private String getFileExtension(String filename) {
        int lastDotIndex = filename.lastIndexOf('.');
        if (lastDotIndex == -1) {
            return "";
        }
        return filename.substring(lastDotIndex + 1);
    }

    private String extractFileNameFromUrl(String imageUrl) {
        try {
            // https://bucket-name.s3.amazonaws.com/folder/filename.ext 형태에서 folder/filename.ext 추출
            String[] parts = imageUrl.split(".s3.amazonaws.com/");
            if (parts.length == 2) {
                return parts[1];
            }
        } catch (Exception e) {
            log.error("URL에서 파일명 추출 실패: {}", imageUrl, e);
        }
        return null;
    }
}