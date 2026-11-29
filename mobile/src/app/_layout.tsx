import { InnAi } from '../components/room/InnAi';
import { useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useFilterStore } from '../store/useFilterStore';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { HeroUINativeProvider } from 'heroui-native';
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '../../global.css';

const queryClient = new QueryClient();

export default function RootLayout() {
  useEffect(()=>{void useAuthStore.getState().checkAuth();},[]);
  const account=useAuthStore(s=>s.user?.maNguoiDung);
  const initializing=useAuthStore(s=>s.isLoading);
  useEffect(()=>{if(!initializing) void useFilterStore.getState().loadFavoritesFromStorage();},[account,initializing]);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider>
        <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tenant)" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(landlord)" />
          <Stack.Screen
            name="(admin)"
            options={{
              gestureEnabled: false,
              animation: 'fade',
            }}
          />
          <Stack.Screen
            name="room/filter-modal"
            options={{
              presentation: 'modal',
            }}
          />
        </Stack>
        <InnAi/>
        </QueryClientProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  );
}
