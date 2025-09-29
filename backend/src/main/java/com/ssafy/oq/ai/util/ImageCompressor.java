package com.ssafy.oq.ai.util;

import net.coobird.thumbnailator.Thumbnails;
import lombok.extern.slf4j.Slf4j;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.Base64;

@Slf4j
public class ImageCompressor {

    private static final int MAX_WIDTH = 300;
    private static final int MAX_HEIGHT = 400;
    private static final double QUALITY = 0.7;

    public static String compressBase64Image(String base64Image) {
        try {
            byte[] imageBytes = Base64.getDecoder().decode(base64Image);

            ByteArrayOutputStream outputStream = new ByteArrayOutputStream();

            Thumbnails.of(new ByteArrayInputStream(imageBytes))
                    .size(MAX_WIDTH, MAX_HEIGHT)
                    .outputQuality(QUALITY)
                    .outputFormat("jpg")
                    .toOutputStream(outputStream);

            byte[] compressedBytes = outputStream.toByteArray();
            String compressed = Base64.getEncoder().encodeToString(compressedBytes);

            log.info("이미지 압축 완료: {}KB -> {}KB",
                    imageBytes.length / 1024,
                    compressedBytes.length / 1024);

            return compressed;

        } catch (Exception e) {
            log.error("이미지 압축 실패", e);
            return base64Image;
        }
    }
}