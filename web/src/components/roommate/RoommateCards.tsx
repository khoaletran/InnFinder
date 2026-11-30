import { Card } from '@heroui/react';
import { ArrowRight, Calendar, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PageContainer } from '@/components/common/PageContainer';
import { roommateService } from '@/services/roommate.service';
import type { RoommateGender, RoommatePost } from '@/services/roommate.service';
import { useAuthStore } from '@/store/useAuthStore';
import { formatVNDShort } from '@/utils/formatters';

const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
export const roommatePrice = (price: number) => currency.format(price) + '/người/tháng';
export const roommateDate = (date: string) => date.split('-').reverse().join('/');

export const GENDER_LABELS: Record<RoommateGender, string> = {
  NAM: 'Ưu tiên Nam',
  NU: 'Ưu tiên Nữ',
  KHONG_YEU_CAU: 'Không yêu cầu giới tính',
};

export const ROOMMATE_CRITERIA_PRESETS = [
  'Không hút thuốc',
  'Giờ giấc tự do',
  'Sinh viên',
  'Người đi làm',
  'Sạch sẽ, gọn gàng',
  'Nấu ăn chung',
  'Yên tĩnh',
  'Không thú cưng',
];

export function RoommateCards({
  posts,
  trailingSlot,
}: {
  posts: RoommatePost[];
  trailingSlot?: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {posts.map((post) => {
        const remaining = Math.max(0, post.soNguoiCanTim - (post.soSlotDaDuyet ?? 0));
        const isClosed = post.trangThai === 'DA_DU_NGUOI' || remaining === 0;
        const genderText = GENDER_LABELS[post.gioiTinhUuTien ?? 'KHONG_YEU_CAU'] || GENDER_LABELS.KHONG_YEU_CAU;
        const coverPhoto = post.anhPhong || null;

        return (
          <Link
            key={post.id}
            to={'/roommates/' + post.id}
            className="group"
          >
            <Card className="h-full bg-surface rounded-[var(--radius-card)] border border-border hover:border-border-strong shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] overflow-hidden transition-[background-color,border-color,box-shadow] duration-[var(--dur-fast)] flex flex-col justify-between p-0 cursor-pointer">
              <div>
                <div className="relative aspect-[16/10] w-full bg-surface-muted overflow-hidden">
                  {coverPhoto ? (
                    <img
                      src={coverPhoto}
                      alt={post.khuVuc}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center bg-accent-soft text-accent">
                      <Users size={28} aria-hidden />
                    </div>
                  )}

                  <span
                    className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-[var(--radius-badge)] text-[11px] font-semibold shadow-xs ${
                      isClosed ? 'bg-slate-900/85 text-white' : 'bg-accent text-white'
                    }`}
                  >
                    {isClosed ? 'Đã đủ người' : `Còn ${remaining}/${post.soNguoiCanTim} chỗ`}
                  </span>

                  {post.gioiTinhUuTien && post.gioiTinhUuTien !== 'KHONG_YEU_CAU' && (
                    <span className="absolute top-2.5 right-2.5 rounded-[var(--radius-badge)] bg-surface/95 px-2 py-0.5 text-[11px] font-semibold text-text-secondary shadow-xs">
                      {genderText}
                    </span>
                  )}
                </div>

                <Card.Content className="p-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-text text-sm line-clamp-1 group-hover:text-accent transition-colors">
                      Cần thêm {post.soNguoiCanTim} người ở ghép
                    </h3>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-base font-extrabold text-accent tracking-tight tabular-nums">
                      {formatVNDShort(post.chiPhiMoiNguoi, '/người')}
                    </span>
                    <span className="text-[11px] text-text-muted flex items-center gap-1 shrink-0 tabular-nums">
                      <Calendar className="w-3 h-3" />
                      {roommateDate(post.ngayVaoO)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-xs text-text-secondary">
                    <MapPin className="w-3.5 h-3.5 text-text-muted shrink-0" />
                    <span className="truncate">{post.khuVuc}</span>
                  </div>

                  {post.tieuChi && post.tieuChi.length > 0 && (
                    <p className="text-[11px] text-text-muted line-clamp-1">
                      {post.tieuChi.slice(0, 2).join(' · ')}
                      {post.tieuChi.length > 2 && ` · +${post.tieuChi.length - 2}`}
                    </p>
                  )}
                </Card.Content>
              </div>

              <Card.Footer className="px-3 pb-3 pt-2 flex items-center justify-between border-t border-border">
                <span className="text-[11px] font-medium text-text-muted truncate pr-2">
                  {post.loaiPhong || 'Phòng trọ'}
                </span>
              </Card.Footer>
            </Card>
          </Link>
        );
      })}
      {trailingSlot}
    </div>
  );
}

export function RoommateBookingLink({ id }: { id: string }) {
  const userId = useAuthStore((state) => state.user?.maNguoiDung);
  const isChuTro = useAuthStore((state) => state.isChuTro);
  const booking = useQuery({
    queryKey: ['roommates', 'booking', userId, id],
    queryFn: () => roommateService.booking(id),
    enabled: !!userId && !isChuTro,
    retry: false,
  });
  if (isChuTro) return null;
  const postId = booking.data?.baiDangId;
  return (
    <Link
      to={postId ? '/roommates/' + postId : '/appointments/' + id + '/roommates'}
      className="block rounded-xl border border-teal-700 bg-teal-50/50 hover:bg-teal-50 px-4 py-2.5 text-center text-xs font-bold text-teal-800 transition-colors"
    >
      {postId ? 'Quản lý bài ở ghép' : 'Tìm bạn ở ghép'}
    </Link>
  );
}

export function RoommateLanding() {
  const query = useQuery({
    queryKey: ['roommates', 'preview'],
    queryFn: () => roommateService.list({ limit: 4 }),
    retry: false,
  });
  const items = query.data?.items ?? [];
  const trailingSpanClass =
    items.length === 1
      ? 'lg:col-span-3'
      : items.length === 2
        ? 'sm:col-span-2 lg:col-span-2'
        : items.length === 3
          ? 'lg:col-span-1'
          : '';

  const trailingGuideCard =
    items.length > 0 && items.length < 4 ? (
      <Link
        to="/roommates"
        className={`${trailingSpanClass} group rounded-[var(--radius-card)] border border-dashed border-border-strong bg-surface p-5 flex flex-col justify-between gap-4 hover:border-accent transition-colors`}
      >
        <div className="space-y-2">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--radius-control)] bg-accent-soft text-accent">
            <Users className="w-4 h-4" aria-hidden />
          </span>
          <h3 className="text-base font-bold text-text group-hover:text-accent transition-colors">
            Tìm bạn ở ghép phù hợp
          </h3>
          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed max-w-[44ch]">
            Lọc bài đăng theo khu vực, chi phí mỗi người, giới tính ưu tiên và thói quen sinh hoạt trước khi gửi yêu cầu ghép phòng.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent group-hover:text-accent-hover">
          <span>Khám phá trang Ở ghép</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden />
        </span>
      </Link>
    ) : null;

  return (
    <PageContainer width="wide" className="py-9 space-y-5">
      <section aria-labelledby="roommate-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="roommate-heading" className="text-xl sm:text-2xl font-extrabold tracking-tight text-text">
              Tìm người ở ghép
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              Xem các phòng đang tìm bạn ở ghép, đăng ký tham gia hoặc hỏi trực tiếp dưới bài.
            </p>
          </div>
          <Link
            to="/roommates"
            className="inline-flex items-center gap-1 text-sm font-semibold text-accent hover:text-accent-hover shrink-0"
          >
            <span>Xem tất cả bài ở ghép</span>
            <ArrowRight className="w-4 h-4" aria-hidden />
          </Link>
        </div>
        {items.length > 0 ? (
          <RoommateCards posts={items} trailingSlot={trailingGuideCard} />
        ) : (
          <p className="rounded-[var(--radius-card)] border border-border bg-surface p-6 text-sm text-text-secondary">
            {query.isPending
              ? 'Đang tải bài ở ghép…'
              : query.isError
                ? 'Chưa tải được bài ở ghép.'
                : 'Chưa có bài tìm người ở ghép.'}
          </p>
        )}
      </section>
    </PageContainer>
  );
}
