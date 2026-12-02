import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { adminService } from '@/services/admin.service';
import { useAuthStore } from '@/store/useAuthStore';
import { formatVND } from '@/utils/formatters';

export type AdminNotifCategory = 'MODERATION' | 'COMPLAINT' | 'WITHDRAWAL';
export type AdminNotifKind = 'ROOM' | 'LANDLORD' | 'COMPLAINT' | 'WITHDRAWAL';

export interface AdminNotificationItem {
  id: string;
  kind: AdminNotifKind;
  category: AdminNotifCategory;
  title: string;
  content: string;
  createdAt: string;
  linkUrl: string;
}

interface AdminReadState {
  readByUser: Record<string, string[]>;
  mark: (userKey: string, ids: string[]) => void;
}

const useAdminReadState = create<AdminReadState>()(
  persist(
    (set) => ({
      readByUser: {},
      mark: (userKey, ids) =>
        set((state) => ({
          readByUser: {
            ...state.readByUser,
            [userKey]: [...new Set([...(state.readByUser[userKey] ?? []), ...ids])].slice(-400),
          },
        })),
    }),
    {
      name: 'innfinder_admin_notification_reads',
      partialize: (state) => ({ readByUser: state.readByUser }),
    },
  ),
);

export function useAdminNotifications(limitPerGroup = 10) {
  const userKey = useAuthStore((s) => s.user?.maNguoiDung || s.user?.tenDangNhap || 'admin');
  const { readByUser, mark } = useAdminReadState();

  const query = useQuery({
    queryKey: ['admin', 'notifications-feed', limitPerGroup],
    refetchInterval: 60_000,
    queryFn: async (): Promise<AdminNotificationItem[]> => {
      const [roomsRes, landlordsRes, complaintsRes, transactionsRes] = await Promise.allSettled([
        adminService.getRoomsPaged('CHO_DUYET', 0, limitPerGroup).then((res) => res.content),
        adminService
          .getLandlordRequestsPaged({ trangThai: 'CHO_DUYET', page: 0, size: limitPerGroup })
          .then((res) => res.content),
        adminService
          .getAllComplaintsPaged({ trangThai: 'CHO_DUYET', page: 0, size: limitPerGroup })
          .then((res) => res.content),
        adminService
          .getTransactionsPaged({ trangThai: 'CHO_THANH_TOAN', page: 0, size: limitPerGroup })
          .then((res) => res.content),
      ]);

      const feed: AdminNotificationItem[] = [];

      if (roomsRes.status === 'fulfilled') {
        for (const r of roomsRes.value) {
          if (r.trangThai === 'CHO_DUYET') {
            feed.push({
              id: `admin-room-${r.maPhongTro}`,
              kind: 'ROOM',
              category: 'MODERATION',
              title: 'Tin đăng phòng mới chờ duyệt',
              content: `${r.tieuDe} • ${r.tenChuTro} • ${formatVND(r.giaThue)}`,
              createdAt: r.thoiGianDang || '',
              linkUrl: '/admin/posts',
            });
          }
        }
      }

      if (landlordsRes.status === 'fulfilled') {
        for (const r of landlordsRes.value) {
          if (r.trangThai === 'CHO_DUYET') {
            const reqId = r.maYeuCau || String(r.id);
            feed.push({
              id: `admin-landlord-${reqId}`,
              kind: 'LANDLORD',
              category: 'MODERATION',
              title: 'Hồ sơ CCCD Chủ trọ chờ duyệt',
              content: `${r.hoVaTen} (${r.email}) gửi yêu cầu nâng cấp Chủ trọ`,
              createdAt: r.ngayGui || '',
              linkUrl: '/admin/users',
            });
          }
        }
      }

      if (complaintsRes.status === 'fulfilled') {
        for (const c of complaintsRes.value) {
          if (c.trangThai === 'CHO_DUYET') {
            feed.push({
              id: `admin-complaint-${c.maKhieuNai}`,
              kind: 'COMPLAINT',
              category: 'COMPLAINT',
              title: 'Khiếu nại mới cần xử lý',
              content: `${c.nguoiKhieuNai} phản ánh ${c.doiTuongBiKhieuNai}: ${c.vanDe}`,
              createdAt: c.thoiGian || '',
              linkUrl: '/admin/complaints',
            });
          }
        }
      }

      if (transactionsRes.status === 'fulfilled') {
        for (const t of transactionsRes.value) {
          const isWithdrawal =
            t.loaiGiaoDich === 'RUT_TIEN' || t.loaiGiaoDich === 'YEU_CAU_RUT_TIEN';
          if (isWithdrawal && t.trangThai === 'CHO_THANH_TOAN') {
            feed.push({
              id: `admin-withdraw-${t.maGiaoDich}`,
              kind: 'WITHDRAWAL',
              category: 'WITHDRAWAL',
              title: 'Lệnh rút tiền chờ phê duyệt',
              content: `${t.nguoiThucHien} yêu cầu rút ${formatVND(t.soTien)}${t.tenNganHang ? ` (${t.tenNganHang})` : ''}`,
              createdAt: t.thoiGian || '',
              linkUrl: '/admin/transactions',
            });
          }
        }
      }

      return feed.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
    },
  });

  const readSet = useMemo(() => new Set(readByUser[userKey] ?? []), [readByUser, userKey]);
  const items = query.data ?? [];
  const notifications = useMemo(
    () => items.map((item) => ({ ...item, read: readSet.has(item.id) })),
    [items, readSet],
  );
  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications],
  );

  return {
    notifications,
    unreadCount,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
    markAsRead: (id: string) => mark(userKey, [id]),
    markAllAsRead: () => mark(userKey, notifications.map((item) => item.id)),
  };
}
