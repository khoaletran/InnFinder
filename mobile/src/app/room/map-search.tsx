import { useDiscoveryResults } from '../../services/useDiscoveryResults';
// mobile/src/app/room/map-search.tsx
import React, { useEffect, useState, useRef, useMemo } from "react";
import { View, Text, Pressable, ActivityIndicator, Alert } from "react-native";
import MapView, { Marker, Circle, PROVIDER_DEFAULT } from "react-native-maps";
import * as Location from "expo-location";
import { Button, Card, Chip } from "heroui-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useFilterStore } from "../../store/useFilterStore";
import { useRoomInteractionTracking } from "../../hooks/useRoomInteractionTracking";
import { roomService } from "../../services/room.service";
import { RoomSummaryResponse } from "../../types/room.types";
import { PriceMapMarker } from "../../components/room/PriceMapMarker";
import { FilterModal } from "../../components/room/FilterModal";

import {getDistanceInKm,getValidCoords} from '../../utils/roomCoordinates';
export default function MapSearchScreen() {
  const { filter } = useFilterStore();
  const {rooms, isPending: loading, hasNextPage, fetchNextPage, isFetchingNextPage,isError,refetch} = useDiscoveryResults();
  const [selectedRoom, setSelectedRoom] = useState<RoomSummaryResponse | null>(
    null,
  );
  const [isFilterModalOpen, setIsFilterModalOpen] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState(false);
  const [nearby,setNearby]=useState(false);
  const mapRef = useRef<MapView>(null);
  const [myLocation, setMyLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  useEffect(() => setSelectedRoom(null), [filter]);
  // Tọa độ mặc định ban đầu
  const initialRegion = {
    latitude: 10.8231,
    longitude: 106.6874,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };

  // Nút bấm bay về lại vị trí của bạn
  async function handleRecenter(){
    if(isLocating) return;
    setIsLocating(true);
    try {
      const {status}=await Location.requestForegroundPermissionsAsync();
      if(status!=='granted'){ Alert.alert('Vị trí', 'Hãy cho phép truy cập vị trí để tìm quanh bạn.'); return; }
      const {coords}=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});
      const center={latitude:coords.latitude,longitude:coords.longitude};
      setMyLocation(center);setNearby(true);setSelectedRoom(null);
      mapRef.current?.animateToRegion({...center,latitudeDelta:0.11,longitudeDelta:0.11},500);
    } catch {Alert.alert('Vị trí','Chưa lấy được vị trí hiện tại.');}
    finally {setIsLocating(false);}
  }
  const filteredRooms=rooms.filter(room=>{
    const coords=getValidCoords(room);
    return coords && (!nearby || !myLocation || getDistanceInKm(coords.lat,coords.lng,myLocation.latitude,myLocation.longitude)<=5);
  });
  const filteredRoomIdsKey = useMemo(
    () => filteredRooms.map((r) => r.maPhongTro).join(','),
    [filteredRooms],
  );
  const { trackImpressions, trackClick } = useRoomInteractionTracking({
    source: "map_search",
  });
  useEffect(() => {
    const ids = filteredRooms.map((r) => r.maPhongTro);
    if (ids.length > 0) {
      trackImpressions(ids);
    }
  }, [filteredRoomIdsKey, trackImpressions]);
  function fitResults(){
    const points=rooms.flatMap(room=>{const p=getValidCoords(room);return p?[{latitude:p.lat,longitude:p.lng}]:[]});
    if(points.length===1) mapRef.current?.animateToRegion({...points[0],latitudeDelta:0.025,longitudeDelta:0.025},300);
    if(points.length>1) mapRef.current?.fitToCoordinates(points,{edgePadding:{top:120,bottom:95,left:40,right:40},animated:true});
  }
  return (
    <View className="flex-1 bg-white">
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#0D9488" />
        </View>
      ) : (
        <MapView
          ref={mapRef}
          provider={PROVIDER_DEFAULT}
          style={{ flex:1 }}
          key={JSON.stringify(filter)}
          onMapReady={()=>{if(!nearby)fitResults()}}
          initialRegion={{...initialRegion,...myLocation}}
          showsUserLocation={!!myLocation}
          showsMyLocationButton={false}
        >
          {/* VÒNG TRÒN BÁN KÍNH 5KM QUANH VỊ TRÍ GPS CỦA BẠN */}
          {nearby && myLocation && (
            <Circle
              center={myLocation}
              radius={5000} // 5000m = 5km
              fillColor="rgba(13, 148, 136, 0.08)"
              strokeColor="rgba(13, 148, 136, 0.45)"
              strokeWidth={1.5}
            />
          )}

          {/* RENDER CÁC PHÒNG ĐÃ ĐƯỢC CHUẨN HÓA TỌA ĐỘ */}
          {filteredRooms.map((room) => {
            const coords = getValidCoords(room);
            if (!coords) return null;

            const isSelected = selectedRoom?.maPhongTro === room.maPhongTro;
            return (
              <Marker
                key={room.maPhongTro}
                coordinate={{ latitude: coords.lat, longitude: coords.lng }}
                zIndex={isSelected ? 99 : 1}
                onPress={(e) => {
                  e?.stopPropagation?.();
                  trackClick(room.maPhongTro);
                  setSelectedRoom(room); // Bấm vào cờ phòng hiện ngay Card thông tin!
                }}
              >
                <PriceMapMarker price={room.giaThue} isSelected={isSelected} />
              </Marker>
            );
          })}
        </MapView>
      )}

      {/* Floating Top Search Bar */}
      <View
        className="absolute top-12 left-4 right-4 z-10"
        style={{ elevation: 10 }}
      >
        <Card className="flex-row items-center px-4 py-3 rounded-2xl shadow-md border border-slate-100 bg-white">
          <Pressable onPress={() => router.back()} className="mr-2.5">
            <Ionicons name="arrow-back" size={22} color="#1E293B" />
          </Pressable>
          <View className="flex-1">
            <Text
              numberOfLines={1}
              className="text-sm font-semibold text-slate-800"
            >
              {filter.keyword || "Bản đồ phòng trọ"}
            </Text>
            <Text className="text-[10px] text-teal-700 font-bold">
              {nearby?'Trong 5 km':'Kết quả tìm kiếm'} · {filteredRooms.length} phòng đã tải
            </Text>
          </View>
          {nearby && <Text className="p-2 text-teal-700" onPress={()=>{setNearby(false);setSelectedRoom(null);fitResults();}}>Tất cả</Text>}
          <Pressable onPress={() => setIsFilterModalOpen(true)} className="p-1">
            <Ionicons name="options-outline" size={20} color="#1E293B" />
          </Pressable>
        </Card>
      {(hasNextPage || isError) && <Text style={{backgroundColor:"white",marginTop:4,borderRadius:10,padding:10,textAlign:"center"}} onPress={()=>isError ? void refetch() : !isFetchingNextPage && void fetchNextPage()}>{isError ? "Tải lại kết quả" : "Hiện thêm phòng trên bản đồ"}</Text>}
      </View>

      {/* Nút định vị tròn GPS */}
      <View
        className="absolute right-4 z-20 items-center justify-center"
        style={{
          bottom: selectedRoom ? 215 : 32,
          elevation: 20,
        }}
      >
        {isLocating && (
          <View className="absolute -inset-1.5 rounded-full border-2 border-teal-400 bg-teal-400/25 animate-ping" />
        )}
        <Pressable
          onPress={handleRecenter}
          disabled={isLocating}
          className={`w-12 h-12 rounded-full items-center justify-center shadow-2xl border transition-all active:scale-90 ${
            isLocating
              ? "bg-teal-600 border-teal-500 scale-105"
              : "bg-white border-slate-200/80 active:bg-teal-50"
          }`}
          style={{
            shadowColor: isLocating ? "#0D9488" : "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: isLocating ? 0.45 : 0.2,
            shadowRadius: 8,
          }}
        >
          {isLocating ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="locate" size={24} color="#0D9488" />
          )}
        </Pressable>
      </View>

      {/* Floating Bottom Preview Card: Bấm vào cờ phòng sẽ bật Card này lên */}
      {selectedRoom && (
        <View
          style={{
            position: "absolute",
            bottom: 24,
            left: 16,
            right: 16,
            zIndex: 999,
            elevation: 20,
          }}
        >
          <Card className="p-3 rounded-2xl shadow-2xl border border-slate-100 bg-white relative">
            <Pressable
              onPress={() => setSelectedRoom(null)}
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-slate-100 items-center justify-center z-30 active:bg-slate-200"
            >
              <Ionicons name="close" size={16} color="#64748B" />
            </Pressable>

            <View className="flex-row items-center">
              <Image
                source={{
                  uri:
                    selectedRoom.anhDaiDien ||
                    "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=500",
                }}
                style={{ width: 80, height: 80, borderRadius: 12 }}
                contentFit="cover"
              />

              <Card.Body className="flex-1 ml-3 justify-between h-20 py-0.5 pr-6">
                <View>
                  <Chip variant="soft" color="success" size="sm">
                    <Chip.Label className="text-[10px] font-bold text-teal-800">
                      Đang chọn
                    </Chip.Label>
                  </Chip>
                  <Text
                    numberOfLines={1}
                    className="text-sm font-bold text-slate-900 mt-1"
                  >
                    {selectedRoom.tenLoaiPhong
                      ? `${selectedRoom.tenLoaiPhong} · `
                      : ""}
                    {selectedRoom.diaChi}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between">
                  <Text className="text-teal-700 font-extrabold text-sm">
                    {(selectedRoom.giaThue / 1_000_000).toFixed(1)} triệu/tháng
                  </Text>
                  <Button
                    variant="ghost"
                    size="sm"
                    onPress={() => {
                      trackClick(selectedRoom.maPhongTro);
                      router.push(`/room/${selectedRoom.maPhongTro}` as any);
                    }}
                  >
                    <Button.Label className="text-xs font-bold text-teal-700">
                      Xem chi tiết →
                    </Button.Label>
                  </Button>
                </View>
              </Card.Body>
            </View>
          </Card>
        </View>
      )}

      {/* Modal Bộ Lọc */}
      <FilterModal
        visible={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
      />
    </View>
  );
}
