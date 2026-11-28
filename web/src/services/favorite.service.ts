import { axiosClient } from '@/api/axiosClient';
import type { PageResponse } from '@/types/api.types';
import type { RoomSummaryResponse } from '@/types/room.types';

export const favoriteService = {
  getMyFavorites: async (): Promise<RoomSummaryResponse[]> => {
    return axiosClient.get<unknown, RoomSummaryResponse[]>('/api/favorites');
  },

  getMyFavoritesPaged: async (page = 0, size = 12): Promise<PageResponse<RoomSummaryResponse>> => {
    return axiosClient.get<unknown, PageResponse<RoomSummaryResponse>>('/api/favorites/paged', {
      params: { page, size },
    });
  },

  addFavorite: async (roomId: string): Promise<void> => {
    return axiosClient.post<unknown, void>(`/api/favorites/${roomId}`);
  },

  removeFavorite: async (roomId: string): Promise<void> => {
    return axiosClient.delete<unknown, void>(`/api/favorites/${roomId}`);
  },
};

export default favoriteService;
