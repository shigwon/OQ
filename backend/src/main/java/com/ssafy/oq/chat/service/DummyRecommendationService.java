package com.ssafy.oq.chat.service;

import com.ssafy.oq.chat.dto.SaveRecommendationRequestDto;
import com.ssafy.oq.chat.dto.SaveRecommendationRequestDto.RecommendationSetDto;
import com.ssafy.oq.chat.dto.SaveRecommendationRequestDto.RecommendationItemRequestDto;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class DummyRecommendationService {

    private static final String DUMMY_IMAGE_BASE64 = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAQ4B4ADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCO";

    public SaveRecommendationRequestDto createDummyRecommendation(Integer chatMessageId) {
        List<RecommendationSetDto> sets = new ArrayList<>();

        for (int setNumber = 1; setNumber <= 3; setNumber++) {
            List<RecommendationItemRequestDto> items = new ArrayList<>();

            RecommendationItemRequestDto topItem = RecommendationItemRequestDto.builder()
                    .clothingType("상의")
                    .filename("dummy_top_set" + setNumber + ".jpg")
                    .imageBase64(DUMMY_IMAGE_BASE64)
                    .build();

            RecommendationItemRequestDto bottomItem = RecommendationItemRequestDto.builder()
                    .clothingType("하의")
                    .filename("dummy_bottom_set" + setNumber + ".jpg")
                    .imageBase64(DUMMY_IMAGE_BASE64)
                    .build();

            items.add(topItem);
            items.add(bottomItem);

            RecommendationSetDto setDto = RecommendationSetDto.builder()
                    .setNumber(setNumber)
                    .items(items)
                    .build();

            sets.add(setDto);
        }

        return SaveRecommendationRequestDto.builder()
                .chatMessageId(chatMessageId)
                .sets(sets)
                .build();
    }
}