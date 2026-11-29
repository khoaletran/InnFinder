import { Card } from '@heroui/react';
import { ArrowUpRight, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { RoommateGender, RoommatePost } from '@/services/roommate.service';
import { formatElectricityPrice, formatVNDShort, formatWaterPrice } from '@/utils/formatters';

interface Props {
  post: RoommatePost;
  index: number;
}

const GENDER_BADGE_LABELS: Record<RoommateGender, string> = {
  NAM: 'Ưu tiên Nam',
  NU: 'Ưu tiên Nữ',
  KHONG_YEU_CAU: '',
};

export function ChatRoommateCard({ post, index }: Props) {
  const remaining = Math.max(0, post.soNguoiCanTim - (post.soSlotDaDuyet ?? 0));
  const title = post.loaiPhong || `Cần ${post.soNguoiCanTim} người ở ghép`;
  const genderLabel =
    post.gioiTinhUuTien && post.gioiTinhUuTien !== 'KHONG_YEU_CAU'
      ? GENDER_BADGE_LABELS[post.gioiTinhUuTien]
      : '';
  const hasElectricity = post.giaDien !== undefined && post.giaDien !== null;
  const hasWater = post.giaNuoc !== undefined && post.giaNuoc !== null;

  return (
    <Card className="gap-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-xs">
      <div className="flex gap-3 p-3">
        <Link
          to={`/roommates/${post.id}`}
          className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-teal-50 flex items-center justify-center"
          aria-label={`Xem bài ở ghép ${title}`}
        >
          {post.anhPhong ? (
            <img
              src={post.anhPhong}
              alt={title}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <Users className="h-6 w-6 text-teal-600" />
          )}
          <span className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-md bg-white text-[10px] font-bold text-slate-800 shadow-sm">
            {index + 1}
          </span>
        </Link>

        <Card.Content className="min-w-0 flex-1 gap-1 p-0">
          <Link
            to={`/roommates/${post.id}`}
            className="flex items-start gap-1 text-xs font-bold text-slate-900 hover:text-teal-700"
          >
            <span className="line-clamp-1">{title}</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
          </Link>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-extrabold text-teal-700">
              {formatVNDShort(post.chiPhiMoiNguoi)}/người
            </span>
            <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800">
              Còn {remaining}/{post.soNguoiCanTim} chỗ
            </span>
            {genderLabel && (
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                {genderLabel}
              </span>
            )}
          </div>

          {(hasElectricity || hasWater) && (
            <p className="line-clamp-1 text-[11px] font-medium text-slate-600">
              Điện: {formatElectricityPrice(post.giaDien)} · Nước:{' '}
              {formatWaterPrice(
                hasWater
                  ? { gia: post.giaNuoc ?? 0, theoNguoi: Boolean(post.giaNuocTheoNguoi) }
                  : undefined,
              )}
            </p>
          )}

          <p className="line-clamp-1 text-[11px] text-slate-500">{post.khuVuc}</p>

          {!!post.tieuChi?.length && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {post.tieuChi.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </Card.Content>
      </div>

      <Card.Footer className="border-t border-slate-100 bg-slate-50/60 px-3 py-2">
        <Link
          to={`/roommates/${post.id}`}
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-teal-600 text-[11px] font-semibold text-white transition-colors hover:bg-teal-700"
        >
          <Users className="h-3.5 w-3.5" />
          <span>Xem &amp; Đăng ký ở ghép</span>
        </Link>
      </Card.Footer>
    </Card>
  );
}
