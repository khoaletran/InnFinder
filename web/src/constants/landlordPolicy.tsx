import type { ReactNode } from 'react';

export interface BusinessSection {
  title: string;
  content: ReactNode;
}

export const LANDLORD_POLICY_SECTIONS: BusinessSection[] = [
  {
    title: '1. Điểm uy tín khởi tạo & Phân hạng Chủ trọ',
    content: (
      <div className="space-y-2">
        <p>
          Khi hồ sơ Chủ trọ được duyệt, tài khoản được khởi tạo mặc định <strong>80 điểm uy tín</strong>{' '}
          (thang điểm từ <code>0</code> đến <code>100</code>). Hệ thống tự động áp dụng ngưỡng
          phân hạng và chế tài theo điểm số hiện tại:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>90 – 100 điểm:</strong> Chủ trọ Uy tín Cao (ưu tiên hiển thị và huy hiệu uy tín).
          </li>
          <li>
            <strong>81 – 89 điểm:</strong> Chủ trọ Tiêu chuẩn (Tốt).
          </li>
          <li>
            <strong>70 – 80 điểm:</strong> Chủ trọ Tiêu chuẩn (mất nhãn đề xuất nổi bật).
          </li>
          <li>
            <strong>50 – 69 điểm:</strong> Mức Cảnh báo (hệ thống giám sát chặt tần suất phản hồi).
          </li>
          <li>
            <strong>Dưới 50 điểm:</strong> Tự động khóa tài khoản và ẩn toàn bộ phòng trọ cho đến
            khi Quản trị viên xem xét mở khóa.
          </li>
        </ul>
      </div>
    ),
  },
  {
    title: '2. Các trường hợp trừ điểm khi xử lý lịch hẹn',
    content: (
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          <strong>Quá hạn phản hồi lịch hẹn đã có cọc:</strong> Trừ <strong>3 điểm uy tín</strong>{' '}
          và hoàn 100% tiền cọc về Khách thuê.
        </li>
        <li>
          <strong>Chủ trọ hủy lịch sau khi đã xác nhận:</strong> Trừ <strong>5 điểm uy tín</strong>{' '}
          và hoàn 100% tiền cọc về Khách thuê.
        </li>
        <li>
          <strong>Chủ trọ vắng mặt (No-show) khi Khách đã đến đúng hẹn:</strong> Trừ{' '}
          <strong>10 điểm uy tín</strong> và hoàn 100% tiền cọc cho Khách. Nếu tái phạm lần 2 trong
          30 ngày, hệ thống tự động <strong>tạm ẩn toàn bộ bài đăng trong 7 ngày</strong>.
        </li>
        <li>
          <strong>Vi phạm lặp lại nhiều lần (từ 2 lần trong 30 ngày):</strong> Với các lỗi nhẹ lặp
          lại, hệ thống tự động <strong>tạm ẩn toàn bộ bài đăng trong 7 ngày</strong>.
        </li>
      </ul>
    ),
  },
  {
    title: '3. Xử lý khiếu nại & Chế tài theo mức độ vi phạm',
    content: (
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          <strong>Mức độ Nhẹ:</strong> Cảnh cáo nhắc nhở qua hệ thống; nếu cộng dồn nhiều lần vi
          phạm nhẹ sẽ bị trừ thêm <strong>5 điểm</strong>.
        </li>
        <li>
          <strong>Mức độ Trung bình:</strong> Trừ <strong>10 điểm uy tín</strong> và{' '}
          <strong>tạm ẩn toàn bộ bài đăng 7 ngày</strong>.
        </li>
        <li>
          <strong>Mức độ Nặng (gian lận, thu tiền sai quy định, lừa đảo):</strong> Khóa tài khoản
          vĩnh viễn, tịch thu khoản cọc liên quan để hoàn trả và bảo vệ Khách thuê bị hại.
        </li>
      </ul>
    ),
  },
  {
    title: '4. Cơ chế phục hồi & Tích lũy điểm uy tín',
    content: (
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          <strong>Hoàn tất giao dịch thuê thành công:</strong> Cộng <strong>+3 điểm</strong> cho mỗi
          phiếu đặt lịch hoàn thành hợp lệ.
        </li>
        <li>
          <strong>Nhận đánh giá tích cực từ Khách thuê:</strong> Cộng <strong>+2 điểm</strong> với
          đánh giá 5 sao và <strong>+1 điểm</strong> với đánh giá 4 sao (tối đa{' '}
          <strong>+10 điểm trong 30 ngày</strong>).
        </li>
        <li>
          <strong>Chuỗi hoạt động sạch 30 ngày:</strong> Cộng thưởng <strong>+5 điểm</strong> khi
          duy trì 30 ngày liên tiếp không phát sinh vi phạm hoặc khiếu nại hợp lệ.
        </li>
      </ul>
    ),
  },
];
