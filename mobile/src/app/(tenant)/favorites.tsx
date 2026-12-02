// mobile/src/app/(tenant)/favorites.tsx
import React, { useEffect, useState } from "react";
import { View, Text, FlatList, ActivityIndicator, TextInput } from "react-native";
import { Button } from "heroui-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { roomService } from "../../services/room.service";
import { RoomSummaryResponse } from "../../types/room.types";
import { useFilterStore } from "../../store/useFilterStore";
import { FilterModal } from "../../components/room/FilterModal";
import { useQueries } from '@tanstack/react-query';
import type { RoomFilterRequest } from '../../types/room.types';
import { RoomCard } from "../../components/room/RoomCard";

export default function TenantFavoritesScreen() {
  const {localFavoriteRooms, favoritesLoading:loading, favoritesError, loadFavoritesFromStorage} = useFilterStore();
  const [keyword,setKeyword]=useState('');
  const [sort,setSort]=useState(0);
  const [filters,setFilters]=useState<RoomFilterRequest>({});
  const [open,setOpen]=useState(false);
  const amenities=filters.dsTienIch ?? [];
  const details=useQueries({queries:localFavoriteRooms.map(room=>({
    queryKey:['favorite-room-detail',room.maPhongTro],
    enabled:amenities.length>0,staleTime:300000,
    queryFn:()=>roomService.getRoomDetail(room.maPhongTro,{trackView:false})
  }))});
  const normalize=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
  const displayFavorites=localFavoriteRooms.filter((r,i)=>
    normalize(r.tenLoaiPhong+' '+r.diaChi).includes(normalize(keyword.trim()))
    && (filters.minGia===undefined || r.giaThue>=filters.minGia)
    && (filters.minDienTich===undefined || r.dienTich>=filters.minDienTich)
    && (filters.minGiaDien===undefined || (r.giaDien??-1)>=filters.minGiaDien)
    && (filters.minGiaNuoc===undefined || (r.giaNuoc?.gia??-1)>=filters.minGiaNuoc)
    && (filters.minDiemUyTin===undefined || r.diemUyTinChuTro>=filters.minDiemUyTin)
    && (!filters.maLpt || r.maLpt===filters.maLpt)
    && (filters.maxGia===undefined || r.giaThue<=filters.maxGia)
    && (filters.maxDienTich===undefined || r.dienTich<=filters.maxDienTich)
    && (filters.soNguoi===undefined || r.soNguoi>=filters.soNguoi)
    && (filters.maxGiaDien===undefined || (r.giaDien??Infinity)<=filters.maxGiaDien)
    && (filters.maxGiaNuoc===undefined || (r.giaNuoc?.gia??Infinity)<=filters.maxGiaNuoc)
    && (filters.nuocTheoNguoi===undefined || r.giaNuoc?.theoNguoi===filters.nuocTheoNguoi)
    && amenities.every(id=>details[i]?.data?.dsTienIch.some(a=>a.maTienIch===id)));
  if(sort) displayFavorites.sort((a,b)=>sort===1?a.giaThue-b.giaThue:sort===2?b.giaThue-a.giaThue:b.dienTich-a.dienTich);
  return (
    <View className="flex-1 pt-safe bg-slate-50">
      {/* 1. Header chuẩn phong cách InnFinder */}
      <View className="px-4 py-3 bg-white border-b border-slate-200/80">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-xl font-bold text-slate-900">
              Phòng yêu thích
            </Text>
            <Text className="text-xs text-slate-500 mt-0.5">
              Các phòng trọ bạn đã lưu để theo dõi
            </Text>
          </View>
          <View className="px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200">
            <Text className="text-xs font-bold text-teal-700">
              {displayFavorites.length} phòng
            </Text>
          </View>
        </View>
      </View>

      <View className="px-4 py-2 bg-white">
        <TextInput accessibilityLabel="Tìm trong yêu thích" placeholder="Tìm theo địa chỉ, loại phòng" value={keyword} onChangeText={setKeyword}/>
        <View className="flex-row justify-between"><Text onPress={()=>setOpen(true)} className="py-2 text-teal-700">Bộ lọc</Text><Text onPress={()=>setSort(v=>(v+1)%4)} className="py-2 text-teal-700">{['Thứ tự đã lưu','Giá tăng dần','Giá giảm dần','Diện tích lớn'][sort]} ⇅</Text></View>
        <FilterModal visible={open} onClose={()=>setOpen(false)} scopedFilter={filters} onScopedChange={setFilters}/>
        {amenities.length>0 && details.some(d=>d.isError) && <Text onPress={()=>details.forEach(d=>{if(d.isError)void d.refetch()})}>Chưa tải đủ tiện ích · Thử lại</Text>}
        {favoritesError && <Text onPress={loadFavoritesFromStorage}>Không tải được danh sách · Thử lại</Text>}
      </View>
      {/* 2. Danh sách phòng yêu thích từ Backend */}
      {loading || (amenities.length>0 && details.some(d=>d.isPending)) ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#0D9488" />
        </View>
      ) : (
        <FlatList
          data={displayFavorites}
          keyExtractor={(item) => item.maPhongTro}
          renderItem={({ item }) => (
            <RoomCard room={item} variant="horizontal" />
          )}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View className="items-center justify-center py-24 px-6">
              <View className="w-16 h-16 rounded-full bg-slate-100 items-center justify-center mb-3">
                <Ionicons
                  name="heart-dislike-outline"
                  size={32}
                  color="#94A3B8"
                />
              </View>
              <Text className="text-sm font-semibold text-slate-700">
                {localFavoriteRooms.length?"Không có phòng khớp bộ lọc":"Chưa có phòng yêu thích"}
              </Text>
              <Text className="text-xs text-slate-400 mt-1 text-center">
                {localFavoriteRooms.length?"Thử đổi điều kiện hoặc xóa bộ lọc.":"Nhấn biểu tượng trái tim ở phòng trọ để lưu lại."}
              </Text>
              <Button
                variant="primary"
                size="md"
                onPress={() => {if(localFavoriteRooms.length){setKeyword("");setFilters({});}else router.push("/(tenant)");}}
                className="mt-4 rounded-full bg-teal-600 active:bg-teal-700"
              >
                <Button.Label className="text-white font-bold text-xs">
                  {localFavoriteRooms.length?"Xóa bộ lọc":"Khám phá phòng ngay"}
                </Button.Label>
              </Button>
            </View>
          }
        />
      )}
    </View>
  );
}
