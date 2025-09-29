package com.ssafy.oq.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.services.s3.model.*;
import software.amazon.awssdk.services.s3.S3Client;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import jakarta.annotation.PostConstruct;
import java.util.Arrays;
import java.util.List;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class S3SecurityConfig {

    private final S3Client s3Client;
    
    @Value("${aws.s3.bucket-name}")
    private String bucketName;

    @PostConstruct
    public void configureBucketSecurity() {
        try {
            // 버킷 버전 관리 활성화 (데이터 보호)
            enableBucketVersioning();
            
            // 서버 사이드 암호화 설정
            configureBucketEncryption();
            
            // 퍼블릭 액세스 차단
            blockPublicAccess();
            
            // CORS 설정
            configureCors();
            
            log.info("S3 bucket security configuration completed for bucket: {}", bucketName);
        } catch (Exception e) {
            log.error("Failed to configure S3 bucket security", e);
        }
    }

    private void enableBucketVersioning() {
        try {
            PutBucketVersioningRequest versioningRequest = PutBucketVersioningRequest.builder()
                    .bucket(bucketName)
                    .versioningConfiguration(VersioningConfiguration.builder()
                            .status(BucketVersioningStatus.ENABLED)
                            .build())
                    .build();
            
            s3Client.putBucketVersioning(versioningRequest);
            log.info("Bucket versioning enabled for: {}", bucketName);
        } catch (S3Exception e) {
            log.warn("Could not enable bucket versioning: {}", e.getMessage());
        }
    }

    private void configureBucketEncryption() {
        try {
            ServerSideEncryptionConfiguration encryptionConfig = ServerSideEncryptionConfiguration.builder()
                    .rules(ServerSideEncryptionRule.builder()
                            .applyServerSideEncryptionByDefault(ServerSideEncryptionByDefault.builder()
                                    .sseAlgorithm(ServerSideEncryption.AES256)
                                    .build())
                            .build())
                    .build();

            PutBucketEncryptionRequest encryptionRequest = PutBucketEncryptionRequest.builder()
                    .bucket(bucketName)
                    .serverSideEncryptionConfiguration(encryptionConfig)
                    .build();

            s3Client.putBucketEncryption(encryptionRequest);
            log.info("Server-side encryption configured for bucket: {}", bucketName);
        } catch (S3Exception e) {
            log.warn("Could not configure bucket encryption: {}", e.getMessage());
        }
    }

    private void blockPublicAccess() {
        try {
            PublicAccessBlockConfiguration publicAccessBlockConfiguration = PublicAccessBlockConfiguration.builder()
                    .blockPublicAcls(true)
                    .ignorePublicAcls(true)
                    .blockPublicPolicy(true)
                    .restrictPublicBuckets(true)
                    .build();

            PutPublicAccessBlockRequest publicAccessBlockRequest = PutPublicAccessBlockRequest.builder()
                    .bucket(bucketName)
                    .publicAccessBlockConfiguration(publicAccessBlockConfiguration)
                    .build();

            s3Client.putPublicAccessBlock(publicAccessBlockRequest);
            log.info("Public access blocked for bucket: {}", bucketName);
        } catch (S3Exception e) {
            log.warn("Could not block public access: {}", e.getMessage());
        }
    }

    private void configureCors() {
        try {
            CORSRule corsRule = CORSRule.builder()
                    .allowedHeaders("*")
                    .allowedMethods("GET", "PUT", "POST", "DELETE", "HEAD")
                    .allowedOrigins("https://j13c202.p.ssafy.io", "https://todaycuration.site", "http://localhost:3000", "http://localhost:5173") // 프론트엔드 URL
                    .exposeHeaders("ETag", "x-amz-server-side-encryption", "x-amz-request-id")
                    .maxAgeSeconds(3000)
                    .build();

            PutBucketCorsRequest corsRequest = PutBucketCorsRequest.builder()
                    .bucket(bucketName)
                    .corsConfiguration(CORSConfiguration.builder()
                            .corsRules(corsRule)
                            .build())
                    .build();

            s3Client.putBucketCors(corsRequest);
            log.info("CORS configuration set for bucket: {}", bucketName);
        } catch (S3Exception e) {
            log.warn("Could not configure CORS: {}", e.getMessage());
        }
    }
}