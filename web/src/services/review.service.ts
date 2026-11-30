import { axiosClient } from '@/api/axiosClient';
import type { PageResponse } from '@/types/api.types';
import type { ReviewRequestDTO, ReviewResponseDTO } from '@/types/review.types';

export const reviewService = {
  createReview: async (roomId: string, data: ReviewRequestDTO): Promise<ReviewResponseDTO> => {
    return axiosClient.post<unknown, ReviewResponseDTO>(`/api/rooms/${roomId}/reviews`, {
      diem: data.diem,
      noiDung: data.noiDung,
    });
  },

  getRoomReviews: async (roomId: string): Promise<ReviewResponseDTO[]> => {
    return axiosClient.get<unknown, ReviewResponseDTO[]>(`/api/rooms/${roomId}/reviews`);
  },

  getRoomReviewsPaged: async (roomId: string, page = 0, size = 10): Promise<PageResponse<ReviewResponseDTO>> => {
    return axiosClient.get<unknown, PageResponse<ReviewResponseDTO>>(`/api/rooms/${roomId}/reviews/paged`, {
      params: { page, size },
    });
  },

  getLandlordReviews: async (): Promise<ReviewResponseDTO[]> => {
    return axiosClient.get<unknown, ReviewResponseDTO[]>('/api/landlord/reviews');
  },

  getLandlordReviewsPaged: async (page = 0, size = 12): Promise<PageResponse<ReviewResponseDTO>> => {
    return axiosClient.get<unknown, PageResponse<ReviewResponseDTO>>('/api/landlord/reviews/paged', {
      params: { page, size },
    });
  },
};

export default reviewService;
