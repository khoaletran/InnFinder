import type { RoommateGender } from '@/services/roommate.service';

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
