export function getDistanceInKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Bán kính trái đất (km)
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// 2. Hàm thông minh tự động chuẩn hóa tọa độ (Tự sửa nếu kinh độ và vĩ độ bị lưu ngược)
export function getValidCoords(
  room: { viDo:string; kinhDo:string },
): { lat: number; lng: number } | null {
  if (!String(room.viDo ?? "").trim() || !String(room.kinhDo ?? "").trim()) return null;
  const c1 = Number(room.viDo);
  const c2 = Number(room.kinhDo);
  if (isNaN(c1) || isNaN(c2)) return null;

  let lat = c1;
  let lng = c2;

  // Ở Việt Nam: Vĩ độ (lat) luôn nằm trong khoảng [8, 24], Kinh độ (lng) nằm trong [102, 110]
  // Nếu viDo > 90 (ví dụ 106.6297) -> rõ ràng viDo đang giữ Kinh độ, cần đảo ngược lại!
  if (c1 > 90 && c2 <= 90) {
    lat = c2;
    lng = c1;
  } else if (c2 > 90 && c1 <= 90) {
    lat = c1;
    lng = c2;
  }

  // Nếu vẫn ngoài phạm vi Trái Đất [-90, 90] thì bỏ qua
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>90 || Math.abs(lng)>180) return null;

  return { lat, lng };
}

