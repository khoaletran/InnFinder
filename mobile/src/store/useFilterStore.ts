import { useAuthStore } from './useAuthStore';
// mobile/src/store/useFilterStore.ts
import { create } from "zustand";
import { RoomFilterRequest, RoomSummaryResponse } from "../types/room.types";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Thêm roomService vào import
import { roomService } from "../services/room.service";
let generation = 0;
let mutations = Promise.resolve();
const GUEST_FAVORITES_KEY = "@innfinder_guest_favorites";
interface FilterState {
  filter: RoomFilterRequest;
  favoriteIds: string[];
  localFavoriteRooms: RoomSummaryResponse[]; // Danh sách phòng lưu tạm cho khách
  setFilter: (newFilter: Partial<RoomFilterRequest>) => void;
  resetFilter: () => void;
  favoritesLoading: boolean;
  favoritesError: boolean;
  loadFavoritesFromStorage: () => Promise<void>;
  toggleFavorite: (room: RoomSummaryResponse, authenticated: boolean) => Promise<boolean>;
  getActiveFilterCount: () => number;
}

const defaultFilter: RoomFilterRequest = {
  keyword: "",
  minGia: undefined,
  maxGia: undefined,
  minDienTich: undefined,
  maxDienTich: undefined,
  soNguoi: undefined,
  maLpt: undefined,
  dsTienIch: [],
  page: 0,
  size: 20,
  sortBy: "thoiGianDang",
  sortDirection: "DESC",
};

export const useFilterStore = create<FilterState>((set, get) => ({
  filter: defaultFilter,
  favoriteIds: [],
  localFavoriteRooms: [],
  setFilter: (newFilter) =>
    set((state) => ({
      filter: { ...state.filter, ...newFilter, page: newFilter.page ?? 0 },
    })),
  resetFilter: () => set({ filter: { ...defaultFilter } }),
  favoritesLoading: true,
  favoritesError: false,
  loadFavoritesFromStorage: async () => {
    const seq = ++generation;
    const account = useAuthStore.getState().user?.maNguoiDung;
    set({ favoriteIds: [], localFavoriteRooms: [], favoritesLoading:true, favoritesError:false });
    try {
      const rooms: RoomSummaryResponse[] = account ? await roomService.getMyFavorites() :
        JSON.parse(await AsyncStorage.getItem(GUEST_FAVORITES_KEY) || '[]');
      if (seq === generation && account === useAuthStore.getState().user?.maNguoiDung)
        set({localFavoriteRooms:rooms, favoriteIds:rooms.map(r=>r.maPhongTro)});
    } catch {
      if(seq===generation) set({favoritesError:true});
    } finally {
      if(seq===generation) set({favoritesLoading:false});
    }
  },
  toggleFavorite: async (room, authenticated) => {
    const account = useAuthStore.getState().user?.maNguoiDung;
    const seq = generation;
    let saved = false;
    const task = mutations.then(async () => {
      if(seq!==generation || get().favoritesLoading || get().favoritesError || account!==useAuthStore.getState().user?.maNguoiDung) throw Error('Danh sách đang tải');
      const old = get().localFavoriteRooms;
      saved = !get().favoriteIds.includes(room.maPhongTro);
      const rooms = saved ? [room,...old] : old.filter(r=>r.maPhongTro!==room.maPhongTro);
      if(authenticated) await (saved ? roomService.addFavorite(room.maPhongTro) : roomService.removeFavorite(room.maPhongTro));
      else await AsyncStorage.setItem(GUEST_FAVORITES_KEY, JSON.stringify(rooms));
      if(seq===generation && account===useAuthStore.getState().user?.maNguoiDung) set({localFavoriteRooms:rooms,favoriteIds:rooms.map(r=>r.maPhongTro)});
    });
    mutations=task.catch(()=>{});
    await task;
    return saved;
  },
  //sua them loc
  getActiveFilterCount: () => {
    const f = get().filter;
    let count = 0;
    if (f.keyword && f.keyword.trim() !== "") count++;
    if (f.minGia !== undefined || f.maxGia !== undefined) count++;
    if (f.minDienTich !== undefined || f.maxDienTich !== undefined) count++;
    if (f.soNguoi !== undefined) count++;
    if (f.maLpt && f.maLpt.trim() !== "") count++;
    // Tiện ích chỉ tính là 1 tiêu chí bộ lọc
    if (f.dsTienIch && f.dsTienIch.length > 0) count++;
    if(f.minDiemUyTin!==undefined) count++;
    if(f.area) count++;
    if(f.minGiaDien!==undefined || f.minGiaNuoc!==undefined || f.maxGiaDien!==undefined || f.maxGiaNuoc!==undefined || f.nuocTheoNguoi!==undefined) count++;
    return count;
  },
}));
