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

    const response = await fetch('/outfit-api/find-outfits', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: OutfitResponse = await response.json();
    return data;
  } catch (error) {
    console.error('옷 이미지 가져오기 실패:', error);
    throw error;
  }
};