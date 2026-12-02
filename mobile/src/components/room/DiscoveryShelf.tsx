import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { roomService } from '../../services/room.service';
import { useAuthStore } from '../../store/useAuthStore';
import { useRoomInteractionTracking } from '../../hooks/useRoomInteractionTracking';
import { RoomCard } from './RoomCard';
import type { RoomSummaryResponse } from '../../types/room.types';

export function DiscoveryShelf({roomId}:{roomId?:string}){
  const owner=useAuthStore(s=>s.user?.maNguoiDung ?? 'guest');
  return <Shelf key={owner+':'+(roomId??'')} owner={owner} roomId={roomId}/>;
}
function Shelf({owner,roomId}:{owner:string;roomId?:string}){
  const [tab,setTab]=useState('Dành cho bạn');
  const [recent,setRecent]=useState<string[]|null>(null);
  const {width}=useWindowDimensions();
  useFocusEffect(useCallback(()=>{
    let active=true;
    const key='innfinder_recent_rooms:'+owner;
    const history=AsyncStorage.getItem(key).then(raw=>{
      const parsed:unknown=JSON.parse(raw??'[]');
      return Array.isArray(parsed)?parsed.filter((id):id is string=>typeof id==='string').slice(0,8):[];
    }).catch(()=>[] as string[]);
    void history.then(ids=>{if(active)setRecent(ids)});
    const timer=setTimeout(()=>{if(roomId)void history.then(ids=>{
      if(active)return AsyncStorage.setItem(key,JSON.stringify([roomId,...ids.filter(id=>id!==roomId)].slice(0,8)));
    }).catch(()=>{});},5000);
    return ()=>{active=false;clearTimeout(timer);};
  },[owner,roomId]));
  const personalized=tab==='Dành cho bạn';
  const query=useQuery({queryKey:['discovery-shelf',owner,roomId,tab,recent],enabled:recent!==null,queryFn:async()=>{
    if(personalized)return roomService.getRecommendations(recent??[],roomId);
    if(tab==='Giá tốt')return roomService.getBestValueRooms(8);
    return (await roomService.searchRooms({page:0,size:8,minGia:1,sortBy:'thoiGianDang',sortDirection:'DESC'})).content;
  }});
  const source = personalized
    ? (roomId ? 'detail_similar' : 'home_personalized')
    : tab === 'Giá tốt'
      ? 'home_price'
      : 'home_new';
  return <View className="my-3 px-4"><Text className="text-lg font-bold">{roomId?'Phòng tương tự':'Khám phá phòng'}</Text>
    {!roomId && <View className="flex-row flex-wrap gap-2">{['Dành cho bạn','Mới nhất','Giá tốt'].map(t=><Text key={t} onPress={()=>setTab(t)} style={{padding:8,color:t===tab?'#0f766e':'#475569',fontWeight:t===tab?'bold':'normal'}}>{t}</Text>)}</View>}
    {query.isPending?<ActivityIndicator/>:query.isError?<Text onPress={()=>void query.refetch()}>Tải lại gợi ý</Text>:<ShelfList key={tab} rooms={query.data} width={Math.min(width-54,340)} source={source}/>}
  </View>;
}
function ShelfList({rooms,width,source}:{rooms:RoomSummaryResponse[];width:number;source:string}){
  const { onViewableItemsChanged, trackClick } = useRoomInteractionTracking({ source });
  return <FlatList horizontal data={rooms} keyExtractor={r=>r.maPhongTro} showsHorizontalScrollIndicator={false} onViewableItemsChanged={onViewableItemsChanged} ListEmptyComponent={<Text>Chưa có phòng phù hợp.</Text>}
    renderItem={({item})=><View style={{width,paddingRight:10}}><RoomCard room={item} onOpen={()=>trackClick(item.maPhongTro)}/></View>}/>;
}
