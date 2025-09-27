export interface OutfitItem {
  category: string;
  color: string;
  material: string;
}

export interface OutfitSet {
  'set-index': number;
  top: OutfitItem;
  bottom: OutfitItem;
}

export interface OutfitRequestBody {
  'outfit-sets': OutfitSet[];
}

export interface OutfitImageResponse {
  filename: string;
  image_base64: string;
}

export interface OutfitSetResult {
  'set-index': number;
  top: OutfitImageResponse;
  bottom: OutfitImageResponse;
}

export interface OutfitResponse {
  'outfit-sets-results': OutfitSetResult[];
}

export const fetchOutfitImages = async (outfitSets: OutfitSet[]): Promise<OutfitResponse> => {
  try {
    const requestBody: OutfitRequestBody = {
      'outfit-sets': outfitSets
    };

    // AbortController를 사용하여 5분 타임아웃 설정
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 300000); // 5분 = 300,000ms

    const response = await fetch('/outfit-api/find-outfits', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: OutfitResponse = await response.json();
    return data;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error('옷 이미지 API 요청 타임아웃 (5분 초과):', error);
      throw new Error('이미지 생성 시간이 너무 오래 걸립니다. 다시 시도해주세요.');
    }
    console.error('옷 이미지 가져오기 실패:', error);
    throw error;
  }
};