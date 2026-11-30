import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from '@heroui/react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/common/Modal';
import { StatusTabBar } from '@/components/common/StatusTabBar';
import {
  adminService,
  type AdminRoommatePost,
} from '@/services/admin.service';
import { formatDateTime, formatVND } from '@/utils/formatters';

type StatusTab = 'ALL' | 'DANG_TIM' | 'DA_DU_NGUOI' | 'AN_VI_PHAM';

const renderStatusBadge = (status: AdminRoommatePost['trangThai']) => {
  switch (status) {
    case 'DANG_TIM':
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">Đang tìm</span>;
    case 'DA_DU_NGUOI':
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">Đã đủ người</span>;
    case 'AN_VI_PHAM':
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">Đã ẩn vi phạm</span>;
  }
};

export const RoommatesAdminPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [statusTab, setStatusTab] = useState<StatusTab>('ALL');
  const [keyword, setKeyword] = useState('');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [hideTarget, setHideTarget] = useState<AdminRoommatePost | null>(null);
  const [hideReason, setHideReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AdminRoommatePost | null>(null);

  const { data: allPosts = [], isLoading } = useQuery({
    queryKey: ['admin', 'roommates'],
    queryFn: () => adminService.getRoommatePosts(),
  });

  const detailQuery = useQuery({
    queryKey: ['admin', 'roommates', 'detail', detailId],
    queryFn: () => adminService.getRoommatePostDetail(detailId!),
    enabled: Boolean(detailId),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'roommates'] });
  };

  const hideMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      adminService.hideRoommatePost(id, reason),
    onSuccess: () => {
      toast.success('Đã ẩn bài đăng ở ghép vi phạm');
      setHideTarget(null);
      setHideReason('');
      invalidateAll();
    },
    onError: (err: Error) => toast.error(err.message || 'Lỗi ẩn bài đăng'),
  });

  const restoreMutation = useMutation({
    mutationFn: (id: string) => adminService.restoreRoommatePost(id),
    onSuccess: () => {
      toast.success('Đã khôi phục bài đăng ở ghép');
      invalidateAll();
    },
    onError: (err: Error) => toast.error(err.message || 'Lỗi khôi phục bài đăng'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteRoommatePost(id),
    onSuccess: () => {
      toast.success('Đã xóa vĩnh viễn bài đăng ở ghép');
      setDeleteTarget(null);
      if (detailId === deleteTarget?.id) setDetailId(null);
      invalidateAll();
    },
    onError: (err: Error) => toast.error(err.message || 'Lỗi xóa bài đăng'),
  });

  const deleteCommentMutation = useMutation({
    mutationFn: ({ postId, commentId }: { postId: string; commentId: string }) =>
      adminService.deleteRoommateComment(postId, commentId),
    onSuccess: () => {
      toast.success('Đã xóa bình luận vi phạm');
      void queryClient.invalidateQueries({ queryKey: ['admin', 'roommates', 'detail', detailId] });
    },
    onError: (err: Error) => toast.error(err.message || 'Lỗi xóa bình luận'),
  });

  const lockUserMutation = useMutation({
    mutationFn: (userId: string) => adminService.toggleLockUser(userId),
    onSuccess: () => {
      toast.success('Đã cập nhật trạng thái khóa tài khoản người đăng');
      invalidateAll();
    },
    onError: (err: Error) => toast.error(err.message || 'Lỗi cập nhật trạng thái tài khoản'),
  });

  const counts = useMemo(() => {
    return {
      ALL: allPosts.length,
      DANG_TIM: allPosts.filter((p) => p.trangThai === 'DANG_TIM').length,
      DA_DU_NGUOI: allPosts.filter((p) => p.trangThai === 'DA_DU_NGUOI').length,
      AN_VI_PHAM: allPosts.filter((p) => p.trangThai === 'AN_VI_PHAM').length,
    };
  }, [allPosts]);

  const posts = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return allPosts.filter((p) => {
      if (statusTab !== 'ALL' && p.trangThai !== statusTab) return false;
      if (!kw) return true;
      return (
        p.id.toLowerCase().includes(kw) ||
        (p.khuVuc ?? '').toLowerCase().includes(kw) ||
        (p.moTa ?? '').toLowerCase().includes(kw) ||
        (p.tenNguoiDang ?? '').toLowerCase().includes(kw) ||
        (p.maNguoiDang ?? '').toLowerCase().includes(kw)
      );
    });
  }, [allPosts, statusTab, keyword]);

  return (
    <div className="space-y-4">
      <StatusTabBar
        ariaLabel="Lọc bài đăng ở ghép theo trạng thái"
        activeKey={statusTab}
        onChange={(next) => setStatusTab(next)}
        tabs={[
          { key: 'ALL', label: 'Tất cả', count: counts.ALL, icon: Users },
          { key: 'DANG_TIM', label: 'Đang tìm', count: counts.DANG_TIM, icon: CheckCircle2 },
          { key: 'DA_DU_NGUOI', label: 'Đã đủ người', count: counts.DA_DU_NGUOI, icon: ShieldCheck },
          { key: 'AN_VI_PHAM', label: 'Đã ẩn vi phạm', count: counts.AN_VI_PHAM, icon: EyeOff },
        ]}
      />

      <Card className="bg-surface rounded-xl border border-border overflow-hidden p-0">
        <Card.Header className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 text-text-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm khu vực, người đăng, mã bài…"
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-surface-subtle border border-border text-text placeholder:text-text-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 focus:bg-surface focus:border-accent"
            />
          </div>
          <span className="text-xs text-text-muted shrink-0 tabular-nums">
            Hiển thị <strong className="text-text">{posts.length}</strong> bài ở ghép
          </span>
        </Card.Header>
        <Card.Content className="p-0">
          {isLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-text-muted">
              <Loader2 className="w-5 h-5 animate-spin text-accent" />
              <span>Đang tải danh sách bài ở ghép…</span>
            </div>
          ) : posts.length === 0 ? (
            <div className="py-12 text-center text-sm text-text-muted">
              Không có bài đăng ở ghép nào phù hợp bộ lọc.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-subtle border-b border-border text-[11px] font-medium text-text-muted uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4 whitespace-nowrap">Bài đăng &amp; Khu vực</th>
                    <th className="py-3 px-4 whitespace-nowrap">Người đăng</th>
                    <th className="py-3 px-4 whitespace-nowrap">Chi phí / Slot</th>
                    <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {posts.map((post) => (
                    <tr key={post.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="flex items-start gap-2.5">
                          {post.anhPhong ? (
                            <img
                              src={post.anhPhong}
                              alt={post.khuVuc}
                              className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                              <Users className="w-4 h-4 text-slate-400" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {post.loaiPhong} · Cần {post.soNguoiCanTim} người
                            </p>
                            <p className="text-slate-500 flex items-center gap-1 truncate mt-0.5">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="truncate">{post.khuVuc}</span>
                            </p>
                            {(post.soBaoCao ?? 0) > 0 && (
                              <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold">
                                <AlertTriangle className="w-3 h-3" />
                                {post.soBaoCao} báo cáo
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-0.5">
                          <Link
                            to={`/admin/users/${post.maNguoiDang}`}
                            className="font-semibold text-teal-700 hover:underline"
                          >
                            {post.tenNguoiDang || post.maNguoiDang}
                          </Link>
                          <span className="text-[11px] text-slate-400 font-mono">
                            #{post.maNguoiDang}
                          </span>
                          {post.taiKhoanBiKhoa && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700">
                              <Lock className="w-3 h-3" />
                              Tài khoản đang bị khóa
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                        <p className="font-bold text-slate-900">{formatVND(post.chiPhiMoiNguoi)}/người</p>
                        <p className="text-slate-500 mt-0.5">
                          Đã nhận {post.soSlotDaDuyet}/{post.soNguoiCanTim} chỗ
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        {renderStatusBadge(post.trangThai)}
                        {post.lyDoAn && (
                          <p className="text-[11px] text-rose-700 mt-1 max-w-[180px] line-clamp-2">
                            {post.lyDoAn}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailId(post.id)}
                            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
                            title="Xem chi tiết & bình luận"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Chi tiết</span>
                          </button>

                          {post.trangThai === 'AN_VI_PHAM' ? (
                            <button
                              type="button"
                              disabled={restoreMutation.isPending}
                              onClick={() => restoreMutation.mutate(post.id)}
                              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold cursor-pointer"
                              title="Khôi phục bài đăng"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Khôi phục</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setHideTarget(post)}
                              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold cursor-pointer"
                              title="Ẩn bài vi phạm"
                            >
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Ẩn bài</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={lockUserMutation.isPending}
                            onClick={() => lockUserMutation.mutate(post.maNguoiDang)}
                            className={`inline-flex items-center justify-center size-8 rounded-lg border cursor-pointer ${
                              post.taiKhoanBiKhoa
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            }`}
                            title={post.taiKhoanBiKhoa ? 'Mở khóa tài khoản người đăng' : 'Khóa tài khoản người đăng'}
                          >
                            {post.taiKhoanBiKhoa ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(post)}
                            className="inline-flex items-center justify-center size-8 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            title="Xóa vĩnh viễn bài đăng"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card.Content>
      </Card>

      {/* Modal chi tiết bài & bình luận */}
      <Modal
        isOpen={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title="Chi tiết bài đăng ở ghép"
        maxWidth="2xl"
      >
        {detailQuery.isLoading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-teal-700" />
            <span>Đang tải chi tiết…</span>
          </div>
        ) : detailQuery.data ? (
          <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-sm text-slate-900">
                  {detailQuery.data.post.loaiPhong} · {detailQuery.data.post.khuVuc}
                </span>
                {renderStatusBadge(detailQuery.data.post.trangThai)}
              </div>
              <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                {detailQuery.data.post.moTa}
              </p>
              <div className="flex flex-wrap gap-3 text-slate-500 pt-1">
                <span>Người đăng: <strong className="text-slate-800">{detailQuery.data.post.tenNguoiDang}</strong></span>
                <span>Chi phí: <strong className="text-teal-700">{formatVND(detailQuery.data.post.chiPhiMoiNguoi)}</strong></span>
                {detailQuery.data.post.taoLuc && <span>Đăng lúc: {formatDateTime(detailQuery.data.post.taoLuc)}</span>}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold text-slate-900">
                Bình luận dưới bài ({detailQuery.data.comments.length})
              </h4>
              {detailQuery.data.comments.length === 0 ? (
                <p className="text-slate-400 italic">Chưa có bình luận nào.</p>
              ) : (
                <div className="space-y-2">
                  {detailQuery.data.comments.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl border border-slate-200 flex items-start justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">
                          {c.tenNguoiViet}{' '}
                          {c.chuBai && <span className="text-teal-700">(Chủ bài)</span>}
                        </p>
                        <p className="text-slate-600 mt-0.5">{c.noiDung}</p>
                      </div>
                      <button
                        type="button"
                        disabled={deleteCommentMutation.isPending}
                        onClick={() =>
                          deleteCommentMutation.mutate({
                            postId: detailQuery.data!.post.id,
                            commentId: c.id,
                          })
                        }
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        title="Xóa bình luận vi phạm"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Modal ẩn bài */}
      <Modal
        isOpen={Boolean(hideTarget)}
        onClose={() => {
          setHideTarget(null);
          setHideReason('');
        }}
        title="Ẩn bài đăng ở ghép vi phạm"
        maxWidth="sm"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setHideTarget(null);
                setHideReason('');
              }}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!hideReason.trim() || hideMutation.isPending}
              onClick={() =>
                hideTarget && hideMutation.mutate({ id: hideTarget.id, reason: hideReason })
              }
              className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-xl cursor-pointer"
            >
              {hideMutation.isPending ? 'Đang xử lý…' : 'Xác nhận ẩn bài'}
            </button>
          </div>
        }
      >
        <div className="space-y-2.5 text-xs">
          <p className="text-slate-600">
            Nhập lý do ẩn bài đăng của <strong>{hideTarget?.tenNguoiDang}</strong>:
          </p>
          <textarea
            rows={3}
            value={hideReason}
            onChange={(e) => setHideReason(e.target.value)}
            placeholder="Ví dụ: Nội dung sai sự thật / Spam / Quấy rối…"
            className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/30"
          />
        </div>
      </Modal>

      {/* Modal xóa vĩnh viễn */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Xóa vĩnh viễn bài đăng ở ghép?"
        maxWidth="sm"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
            >
              {deleteMutation.isPending ? 'Đang xóa…' : 'Xác nhận xóa'}
            </button>
          </div>
        }
      >
        <p className="text-xs text-slate-600 leading-relaxed">
          Bài đăng, toàn bộ bình luận và đơn đăng ký ở ghép liên quan sẽ bị xóa khỏi hệ thống và không thể khôi phục.
        </p>
      </Modal>
    </div>
  );
};
