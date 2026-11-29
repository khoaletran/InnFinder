import * as Location from 'expo-location';
import {extractNearbyPlaceQuery,isNearbyLocationPrompt} from '../../utils/chatLocation';
import {resolveBestPlaceMatch} from '../../utils/geocoding';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { axiosClient } from '../../api/axiosClient';
import { useAuthStore } from '../../store/useAuthStore';
import { useFilterStore } from '../../store/useFilterStore';
import type { ChatMessage, ChatRequest, ChatResponse } from '../../types/chat.types';

export function InnAi() {
  const path = usePathname();
  const initializing=useAuthStore(s=>s.isLoading);
  const account = useAuthStore(s=>s.user?.maNguoiDung);
  const mode = useAuthStore(s=>s.activeMode);
  if(initializing || mode!=='TENANT' || !(['/','/search','/favorites','/room/map-search'].includes(path) || /^\/room\/PT\d+$/.test(path))) return null;
  return <Conversation key={account ?? 'guest'} path={path}/>;
}

function Conversation({path}:{path:string}) {
  const insets=useSafeAreaInsets();
  const [open,setOpen]=useState(false);
  const [messages,setMessages]=useState<ChatMessage[]>([]);
  const [input,setInput]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const last=useRef<ChatResponse|null>(null);
  const pending=useRef<AbortController|null>(null);
  const scroll=useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(()=>()=>pending.current?.abort(),[]);
  function go(id:string,kind:'room'|'roommate'|'booking'){
    setOpen(false);
    if(kind==='booking' && !useAuthStore.getState().isAuthenticated){router.push({pathname:'/(auth)/login',params:{bookingRoomId:id}});return;}
    if(kind==='booking') router.push({pathname:'/booking/schedule-modal',params:{roomId:id}});
    else router.push({pathname:kind==='room'?'/room/[id]':'/roommates/[id]',params:{id}});
  }
  async function send(text:string){
    const message=text.trim();
    if(!message || message.length>1500 || pending.current) return;
    const controller=new AbortController();
    pending.current=controller;
    setBusy(true);setError('');
    try {
      let position:Location.LocationObject|null=null;
      if(isNearbyLocationPrompt(message)){
        const permission=await Location.requestForegroundPermissionsAsync();
        if(permission.granted)position=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced}).catch(()=>null);
      }
      if(controller.signal.aborted)return;
      const query=extractNearbyPlaceQuery(message);
      const target=query?await resolveBestPlaceMatch(query,controller.signal).catch(()=>null):null;
      if(controller.signal.aborted)return;
      const request:ChatRequest={message,userLat:position?.coords.latitude,userLng:position?.coords.longitude,targetLat:target?.lat,targetLng:target?.lng,targetPlaceName:target?.title.slice(0,200)??query?.slice(0,200),history:messages.slice(-8).map(({role,text})=>({role,text:text.slice(0,3000)})),
        currentRoomId:path.match(/^\/room\/(PT\d+)$/)?.[1],
        roomIds:last.current?.rooms?.slice(0,6).map(r=>r.maPhongTro) ?? [],
        criteria:last.current?.criteria ?? undefined,favoriteRoomIds:useFilterStore.getState().favoriteIds.slice(0,50)};
      const response=await axiosClient.post<unknown,ChatResponse>('/api/chat',request,{signal:controller.signal,timeout:60000});
      if(controller.signal.aborted)return;
      last.current=response;
      const id=String(Date.now());
      setMessages(prev=>[...prev,{id:id+'u',role:'user',text:message},{id,role:'assistant',text:response.message,rooms:response.rooms,roommatePosts:response.roommatePosts,suggestions:response.suggestions}]);
      setInput('');
      if(response.action?.type==='OPEN_BOOKING')go(response.action.roomId,'booking');
    } catch (cause) {
      if(!controller.signal.aborted)setError(cause instanceof Error && cause.message ? cause.message : 'Chưa gửi được. Bạn có thể thử lại.');
    }
    finally {
      if(pending.current===controller){pending.current=null;setBusy(false);}
    }
  }
  function close(){pending.current?.abort();pending.current=null;setBusy(false);setOpen(false);}
  return <>
    <Pressable accessibilityRole="button" onPress={()=>setOpen(true)} style={{position:'absolute',right:14,...(path==='/room/map-search'?{top:insets.top+148}:{bottom:insets.bottom+82}),backgroundColor:'#0f766e',paddingHorizontal:14,paddingVertical:10,borderRadius:24}}><Text style={{color:'white',fontWeight:'700'}}>InnAi</Text></Pressable>
    <Modal visible={open} onRequestClose={close} animationType="slide">
      <KeyboardAvoidingView style={{flex:1,backgroundColor:'white',paddingTop:insets.top+12,paddingBottom:Math.max(12,insets.bottom),paddingHorizontal:16}} behavior={Platform.OS==='ios'?'padding':'height'}>
        <View className="flex-row justify-between items-center"><Text className="font-bold text-xl">InnAi</Text><View className="flex-row">{!!messages.length && !busy && <Text onPress={()=>{setMessages([]);last.current=null;setInput('');setError('');}} className="p-3 text-teal-700">Chat mới</Text>}<Text onPress={close} className="p-3">Đóng</Text></View></View>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" onContentSizeChange={()=>scroll.current?.scrollToEnd({animated:false})}>
          {!messages.length && <Text className="py-4">Bạn muốn tìm phòng ở đâu, với ngân sách bao nhiêu?</Text>}
          {messages.map(m=><View key={m.id} className="my-2 p-3 rounded-xl bg-slate-100"><Text className="font-bold">{m.role==='user'?'Bạn':'InnAi'}</Text><Text>{m.text}</Text>
          {m.rooms?.map(r=><Text key={r.maPhongTro} className="text-teal-700 py-2" onPress={()=>go(r.maPhongTro,'room')}>{r.diaChi} · {r.giaThue.toLocaleString('vi-VN')} đ/tháng →</Text>)}
          {m.roommatePosts?.map(p=><Text key={p.id} className="text-teal-700 py-2" onPress={()=>go(p.id,'roommate')}>Ở ghép · {p.khuVuc} →</Text>)}</View>)}
          {last.current?.suggestions?.map(t=><Text key={t} onPress={()=>void send(t)} className="text-teal-700 py-2">{t}</Text>)}
        </ScrollView>
        {!!error && <Text accessibilityRole="alert">{error}</Text>}
        <View className="flex-row items-center gap-2"><TextInput style={{flex:1,minHeight:46}} maxLength={1500} value={input} onChangeText={setInput} editable={!busy} placeholder="Nhập câu hỏi…" onSubmitEditing={()=>void send(input)}/>{busy?<ActivityIndicator/>:<Text className="p-3 text-teal-700 font-bold" onPress={()=>void send(input)}>Gửi</Text>}</View>
      </KeyboardAvoidingView>
    </Modal>
  </>;
}
