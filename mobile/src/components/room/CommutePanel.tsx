import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Text, TextInput, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { searchAddressSuggestions, type AddressSuggestion } from '../../utils/geocoding';
import { fetchRoadRoute, formatDistance, formatDuration } from '../../utils/routing';
import { useAuthStore } from '../../store/useAuthStore';

type Coords = {lat:number;lng:number};
const coordinate = (point:Coords)=>({latitude:point.lat,longitude:point.lng});

export function CommutePanel({origin}:{origin:Coords}){
  const owner=useAuthStore(s=>s.user?.maNguoiDung ?? 'guest');
  return <SavedPlaces key={owner} origin={origin} storageKey={'commute-places:'+owner}/>;
}
function SavedPlaces({origin,storageKey}:{origin:Coords;storageKey:string}){
  const [places,setPlaces]=useState<AddressSuggestion[]|null>(null);
  const [selected,setSelected]=useState<string>();
  const [text,setText]=useState('');
  const [term,setTerm]=useState('');
  useEffect(()=>{
    let active=true;
    AsyncStorage.getItem(storageKey).then(raw=>{
      const data=JSON.parse(raw??'[]');
      if(active)setPlaces(Array.isArray(data)?data.filter(p=>p && typeof p.id==='string' && Number.isFinite(p.lat) && Math.abs(p.lat)<=90 && Number.isFinite(p.lng) && Math.abs(p.lng)<=180 && typeof p.title==='string' && typeof p.fullAddress==='string'):[]);
    }).catch(()=>{if(active)setPlaces([])});
    return ()=>{active=false;};
  },[storageKey]);
  useEffect(()=>{
    if(places!==null)void AsyncStorage.setItem(storageKey,JSON.stringify(places)).catch(()=>{});
  },[places,storageKey]);
  useEffect(()=>{
    const timer=setTimeout(()=>setTerm(text.trim()),350);
    return ()=>clearTimeout(timer);
  },[text]);
  const suggestions=useQuery({queryKey:['commute-address',term,origin],enabled:term.length>=2,queryFn:({signal})=>searchAddressSuggestions(term,signal,origin)});
  const place=places?.find(p=>p.id===selected)??places?.[0];
  const route=useQuery({queryKey:['commute-route',origin,place?.lat,place?.lng],enabled:!!place,queryFn:({signal})=>fetchRoadRoute(origin,place!,signal)});
  const points=route.data?.routeCoords.map(([latitude,longitude])=>({latitude,longitude}))??[];
  return <View className="mx-4 my-3 gap-2">
    <Text className="font-bold text-lg">Từ phòng đến nơi bạn thường đến</Text>
    <MapView key={origin.lat+','+origin.lng+':'+(place?.id??'room')} style={{height:180,borderRadius:12}} initialRegion={{latitude:(origin.lat+(place?.lat??origin.lat))/2,longitude:(origin.lng+(place?.lng??origin.lng))/2,latitudeDelta:Math.max(.015,Math.abs(origin.lat-(place?.lat??origin.lat))*1.7),longitudeDelta:Math.max(.015,Math.abs(origin.lng-(place?.lng??origin.lng))*1.7)}}>
      <Marker coordinate={coordinate(origin)} title="Phòng trọ"/>
      {place && <Marker coordinate={coordinate(place)} title={place.title} pinColor="#0f766e"/>}
      {points.length>1 && <Polyline coordinates={points} strokeColor="#0f766e" strokeWidth={3}/>}
    </MapView>
    <TextInput editable={places!==null} className="rounded-xl border border-slate-200 px-3 py-2" placeholder="Tìm trường học, nơi làm việc…" value={text} onChangeText={setText}/>
    {term===text.trim() && term.length>=2 && (suggestions.isPending?<ActivityIndicator/>:suggestions.data?.length?suggestions.data.slice(0,5).map(p=>
      <Text key={p.id} className="py-2" onPress={()=>{setPlaces(prev=>prev?.some(x=>x.id===p.id)?prev:[...(prev??[]),p]);setSelected(p.id);setText('');}}>{p.fullAddress}</Text>):<Text>Chưa tìm thấy địa điểm.</Text>)}
    {places?.map(p=><View key={p.id} className="flex-row items-center gap-2"><Text className="flex-1 py-2" style={{fontWeight:p.id===place?.id?'bold':'normal'}} onPress={()=>setSelected(p.id)}>{p.title}</Text><Text accessibilityLabel={'Xóa '+p.title} className="p-2" onPress={()=>setPlaces(prev=>prev?.filter(x=>x.id!==p.id)??[])}>Xóa</Text></View>)}
    {place && <View>{route.isPending?<ActivityIndicator/>:<Text>{route.data?.isEstimate?'Ước tính · ':''}{formatDistance(route.data?.distanceMeters??NaN)} · {formatDuration(route.data?.durationSeconds??NaN)}</Text>}
      <Text className="text-teal-700 py-2" onPress={()=>void Linking.openURL('https://www.google.com/maps/dir/?api=1&origin='+origin.lat+','+origin.lng+'&destination='+place.lat+','+place.lng).catch(()=>Alert.alert('Chưa mở được chỉ đường'))}>Chỉ đường trên Google Maps</Text></View>}
  </View>;
}