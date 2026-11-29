import type { RoommatePost } from '@/services/roommate.service';
import type { RoomSummaryResponse } from '@/types/room.types';

export interface SearchCriteria {
  location?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  minElectricityPrice?: number | null;
  maxElectricityPrice?: number | null;
  minWaterPrice?: number | null;
  maxWaterPrice?: number | null;
  waterByPerson?: boolean | null;
  minArea?: number | null;
  maxArea?: number | null;
  capacity?: number | null;
  categoryId?: string | null;
  amenityIds?: string[];
  sort?:
    | 'RELEVANCE'
    | 'PRICE_ASC'
    | 'PRICE_DESC'
    | 'ELECTRICITY_ASC'
    | 'ELECTRICITY_DESC'
    | 'WATER_ASC'
    | 'WATER_DESC';
}

export interface ChatRequest {
  message: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  currentRoomId?: string;
  selectedRoomId?: string;
  roomIds: string[];
  criteria?: SearchCriteria;
  userLat?: number;
  userLng?: number;
  targetLat?: number;
  targetLng?: number;
  targetPlaceName?: string;
  favoriteRoomIds?: string[];
}

export interface ChatResponse {
  message: string;
  rooms: RoomSummaryResponse[];
  roommatePosts?: RoommatePost[];
  action: { type: 'OPEN_BOOKING'; roomId: string } | null;
  criteria: SearchCriteria | null;
  suggestions: string[];
  searchMode: 'SEMANTIC' | 'FILTERED' | 'CONTEXT';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  rooms?: RoomSummaryResponse[];
  roommatePosts?: RoommatePost[];
  suggestions?: string[];
  searchMode?: ChatResponse['searchMode'];
}

export interface AiSearchResponse {
  rooms: RoomSummaryResponse[];
  criteria: SearchCriteria | null;
  searchMode: ChatResponse['searchMode'];
}
