import { useInfiniteQuery } from '@tanstack/react-query';
import { axiosClient } from '../api/axiosClient';
import { useFilterStore } from '../store/useFilterStore';
import { roomService } from './room.service';
import type { RoomSummaryResponse } from '../types/room.types';

export function useDiscoveryResults() {
  const filter = useFilterStore(s => s.filter);
  const query = useInfiniteQuery({
    queryKey: ['mobile-room-search', filter],
    initialPageParam: 0,
    queryFn: async ({pageParam, signal}) => {
      const prompt = filter.keyword?.trim();
      if (prompt && !filter.area) {
        const response = await axiosClient.get<unknown, {rooms: RoomSummaryResponse[]}>('/api/rooms/ai-search/details', {
          signal, timeout: 60000, params: {...filter, keyword: undefined, prompt, limit: 30, dsTienIch: filter.dsTienIch?.join(',') || undefined}
        });
        return {content: response.rooms, total: response.rooms.length, next: undefined};
      }
      const page = await roomService.searchRooms({...filter,keyword:filter.area?undefined:filter.keyword,page:pageParam,size:20},signal);
      return {content:page.content,total:page.totalElements,next: (pageParam+1)*20 < page.totalElements ? pageParam+1 : undefined};
    },
    getNextPageParam: page => page.next,
    retry: filter.keyword?.trim() && !filter.area ? false : 1,
    staleTime: 60000
  });
  return {...query, rooms: query.data?.pages.flatMap(p=>p.content) ?? [], totalElements: query.data?.pages[0]?.total ?? 0};
}
