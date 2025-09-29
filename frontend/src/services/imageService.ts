import type { ImageUploadResponse } from '../types/api';

const API_BASE_URL = `${import.meta.env.VITE_API_BASE_URL}/api`;

class ImageService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('accessToken');
    return {
      'Authorization': token ? `Bearer ${token}` : '',
    };
  }

  async uploadModelImage(file: File): Promise<ImageUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/images/model-image`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        message: 'Failed to upload image'
      }));
      throw new Error(errorData.message || 'Failed to upload image');
    }

    return response.json();
  }

  async deleteModelImage(): Promise<ImageUploadResponse> {
    const response = await fetch(`${API_BASE_URL}/images/model-image`, {
      method: 'DELETE',
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        message: 'Failed to delete image'
      }));
      throw new Error(errorData.message || 'Failed to delete image');
    }

    return response.json();
  }

  async setDefaultMannequin(type: 'male' | 'female'): Promise<ImageUploadResponse> {
    const response = await fetch(`${API_BASE_URL}/images/default-mannequin?type=${type}`, {
      method: 'POST',
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        message: 'Failed to set default mannequin'
      }));
      throw new Error(errorData.message || 'Failed to set default mannequin');
    }

    return response.json();
  }
}

export const imageService = new ImageService();