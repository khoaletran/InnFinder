import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ChatConversationSummary, ChatSsePayload } from '@/services/directChat.service';

interface DirectChatState {
  activeChannelId: string | null;
  lastSeenByChannel: Record<string, number>;
  unreadByChannel: Record<string, number>;
  setActiveChannel: (channelId: string | null) => void;
  markChannelRead: (channelId: string, seenAtMs?: number) => void;
  syncConversationsUnread: (
    items: ChatConversationSummary[],
    currentUserDisplay: string,
  ) => void;
  recordIncomingSse: (payload: ChatSsePayload, currentUserId?: string | null) => boolean;
  reset: () => void;
}

export const useDirectChatStore = create<DirectChatState>()(
  persist(
    (set, get) => ({
      activeChannelId: null,
      lastSeenByChannel: {},
      unreadByChannel: {},

      setActiveChannel: (channelId) => {
        if (!channelId) {
          set({ activeChannelId: null });
          return;
        }
        const now = Date.now();
        set((state) => {
          const nextUnread = { ...state.unreadByChannel };
          delete nextUnread[channelId];
          return {
            activeChannelId: channelId,
            lastSeenByChannel: {
              ...state.lastSeenByChannel,
              [channelId]: Math.max(state.lastSeenByChannel[channelId] ?? 0, now),
            },
            unreadByChannel: nextUnread,
          };
        });
      },

      markChannelRead: (channelId, seenAtMs) => {
        if (!channelId) return;
        const ts = seenAtMs ?? Date.now();
        set((state) => {
          const nextUnread = { ...state.unreadByChannel };
          delete nextUnread[channelId];
          return {
            lastSeenByChannel: {
              ...state.lastSeenByChannel,
              [channelId]: Math.max(state.lastSeenByChannel[channelId] ?? 0, ts),
            },
            unreadByChannel: nextUnread,
          };
        });
      },

      syncConversationsUnread: (items, currentUserDisplay) => {
        if (!items || items.length === 0) return;
        const { activeChannelId, lastSeenByChannel, unreadByChannel } = get();
        let changed = false;
        const nextUnread = { ...unreadByChannel };

        for (const item of items) {
          if (!item.lastMessage || !item.updatedAtMs) continue;
          const isOwnLastMessage =
            Boolean(currentUserDisplay) && item.lastSenderName === currentUserDisplay;
          const lastSeen = lastSeenByChannel[item.channelId] ?? 0;

          if (isOwnLastMessage || item.channelId === activeChannelId || item.updatedAtMs <= lastSeen) {
            if (nextUnread[item.channelId]) {
              delete nextUnread[item.channelId];
              changed = true;
            }
          } else if (!nextUnread[item.channelId]) {
            nextUnread[item.channelId] = 1;
            changed = true;
          }
        }

        if (changed) {
          set({ unreadByChannel: nextUnread });
        }
      },

      recordIncomingSse: (payload, currentUserId) => {
        if (!payload?.channelId || !payload?.message) return false;
        if (currentUserId && payload.message.senderId === currentUserId) {
          return false;
        }
        const { activeChannelId } = get();
        if (activeChannelId === payload.channelId) {
          get().markChannelRead(payload.channelId, payload.updatedAtMs || Date.now());
          return false;
        }
        set((state) => ({
          unreadByChannel: {
            ...state.unreadByChannel,
            [payload.channelId]: (state.unreadByChannel[payload.channelId] ?? 0) + 1,
          },
        }));
        return true;
      },

      reset: () => set({ activeChannelId: null, unreadByChannel: {} }),
    }),
    {
      name: 'innfinder-direct-chat-read-state',
      partialize: (state) => ({
        lastSeenByChannel: state.lastSeenByChannel,
      }),
    },
  ),
);
