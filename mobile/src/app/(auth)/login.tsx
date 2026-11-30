import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { AuthMapPortal } from '../../components/auth/AuthMapPortal';

export default function LoginScreen() {
  const { roommatePostId, bookingRoomId } = useLocalSearchParams<{ roommatePostId?: string; bookingRoomId?: string }>();
  const safePostId = typeof roommatePostId === 'string' && /^[A-Za-z0-9]{20}$/.test(roommatePostId)
    ? roommatePostId : undefined;
  return <AuthMapPortal initialMode="login" bookingRoomId={typeof bookingRoomId==="string" && /^PT(?:\d{10}|\d{12})$/.test(bookingRoomId)?bookingRoomId:undefined} roommatePostId={safePostId} />;
}
