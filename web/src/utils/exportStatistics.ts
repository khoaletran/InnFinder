import type { AdminRevenueInsightResponse, AdminStatisticsResponse } from '@/types/admin.types';
import type { CellValue, Workbook, Worksheet } from 'exceljs';

const NUMBER = '#,##0;[Red](#,##0);"–"';
const MONEY = '#,##0" đ";[Red](#,##0)" đ";"–"';
const PERCENT = '0.0%;[Red](0.0%);"–"';

export async function buildStatisticsWorkbook(
  stats: AdminStatisticsResponse,
  periodLabel: string,
  insight?: AdminRevenueInsightResponse,
): Promise<Workbook> {
  const { Workbook } = await import('exceljs');
  const workbook = new Workbook();
  workbook.creator = 'InnFinder';
  workbook.created = new Date();
  workbook.calcProperties.fullCalcOnLoad = true;
  const generatedAt = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

  function sheet(name: string, title: string, headers: string[], widths: number[], note: string): Worksheet {
    const ws = workbook.addWorksheet(name, {
      views: [{ state: 'frozen', ySplit: 6, showGridLines: false }],
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 },
    });
    ws.columns = widths.map((width) => ({ width }));
    for (let row = 1; row <= 4; row++) ws.mergeCells(row, 1, row, headers.length);
    ws.getCell('A1').value = title;
    ws.getCell('A1').font = { name: 'Calibri', size: 19, bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF134E4A' } };
    ws.getRow(1).height = 40;
    ws.getCell('A2').value = `INNFINDER  |  ${periodLabel}`;
    ws.getCell('A3').value = `Xuất lúc ${generatedAt} (giờ Việt Nam)  |  Đơn vị tiền tệ VND`;
    ws.getCell('A4').value = note;
    ws.getRow(4).height = 46;
    ws.getCell('A4').alignment = { wrapText: true, vertical: 'middle' };
    const header = ws.getRow(6);
    header.values = headers;
    header.height = 32;
    header.eachCell((cell) => {
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
      cell.alignment = { vertical: 'middle', wrapText: true };
    });
    ws.headerFooter.oddFooter = '&LInnFinder&C' + periodLabel + '&RTrang &P / &N';
    return ws;
  }

  function rows(ws: Worksheet, values: CellValue[][], formats: Record<number, string> = {}) {
    for (const valuesRow of values) {
      const row = ws.addRow(valuesRow);
      row.height = 28;
      row.eachCell({ includeEmpty: true }, (cell, column) => {
        cell.font = { name: 'Calibri', size: 11, color: { argb: 'FF1E293B' } };
        cell.alignment = { vertical: 'middle', wrapText: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: row.number % 2 ? 'FFF0FDFA' : 'FFFFFFFF' } };
        if (formats[column]) cell.numFmt = formats[column];
      });
    }
    if (values.length) ws.autoFilter = { from: { row: 6, column: 1 }, to: { row: ws.rowCount, column: ws.columnCount } };
    ws.pageSetup.printTitlesRow = '1:6';
    ws.pageSetup.printArea = `A1:${ws.getColumn(ws.columnCount).letter}${ws.rowCount}`;
  }

  const summary = sheet('01 Tong quan', 'BÁO CÁO QUẢN TRỊ KINH DOANH', ['Nhóm', 'Chỉ tiêu', 'Giá trị', 'Diễn giải'], [22, 40, 24, 65],
    'Nguồn số liệu từ hệ thống tại thời điểm xuất. Doanh thu ghi nhận theo API, bao gồm phí xử lý vắng mặt khi phát sinh.');
  rows(summary, [
    ['Kinh doanh', 'Doanh thu ghi nhận', stats.tongDoanhThu, 'Số tổng hợp do hệ thống trả về cho kỳ đã chọn.'],
    ['Kinh doanh', 'Lịch thuê hoàn thành', stats.soLichHoanThanh, 'Phiếu đặt lịch đạt HOAN_THANH.'],
    ['Nguồn cung', 'Tổng phòng', stats.tongSoPhong, 'Số phòng theo kỳ ngày đăng.'],
    ['Nguồn cung', 'Phòng đã duyệt', stats.soPhongDaDuyet, 'Trạng thái duyệt, có thể còn cờ tạm ẩn hoặc chế tài.'],
    ['Nguồn cung', 'Phòng chờ duyệt', stats.soPhongChoDuyet, 'Cần xử lý hàng đợi kiểm duyệt.'],
    ['Nguồn cung', 'Phòng hoàn thành', stats.soPhongHoanThanh, 'Phòng đã chuyển sang HOAN_THANH.'],
    ['Nguồn cung', 'Phòng hủy', stats.soPhongHuy, 'Phòng ở trạng thái HUY.'],
    ['Khách hàng', 'Tổng người dùng', stats.tongNguoiDung, 'Theo bộ lọc của API.'],
    ['Khách hàng', 'Khách hàng', stats.soKhachHang, 'Theo phân nhóm người dùng của API.'],
    ['Khách hàng', 'Chủ trọ', stats.soChuTro, 'Tài khoản được kích hoạt chủ trọ.'],
    ['Vận hành', 'Hồ sơ chủ trọ chờ duyệt', stats.soChuTroChoDuyet, 'Hàng đợi hiện tại.'],
    ['Vận hành', 'Khiếu nại chờ duyệt', stats.soKhieuNaiChoDuyet ?? null, 'Hàng đợi hiện tại.'],
  ], { 3: NUMBER });
  summary.getCell('C7').numFmt = MONEY;
  const comparison = stats.soSanhKyTruoc;
  if (comparison?.coSoSanh) rows(summary, [
    ['So sánh kỳ', 'Doanh thu kỳ trước', comparison.doanhThuKyTruoc, 'Kỳ so sánh do API xác định.'],
    ['So sánh kỳ', 'Biến động doanh thu', comparison.phanTramBienDongDoanhThu === null ? null : comparison.phanTramBienDongDoanhThu / 100, 'Để trống khi thiếu cơ sở so sánh.'],
  ], { 3: MONEY });
  if (comparison?.coSoSanh) summary.getCell(`C${summary.rowCount}`).numFmt = PERCENT;

  const revenue = sheet('02 Doanh thu', 'DOANH THU VÀ KẾT QUẢ THUÊ', ['Kỳ', 'Doanh thu (VND)', 'Lịch đặt', 'Hoàn thành', 'Tỷ lệ chốt'], [24, 27, 20, 20, 23],
    'Khi lọc theo năm, các dòng thể hiện từng tháng. Lịch thuê dùng ngày hẹn, phí vắng mặt dùng ngày giao dịch theo cách tổng hợp của API.');
  rows(revenue, stats.bieuDoDoanhThu.map((p) => [p.nhan, p.doanhThu, p.soLichDat ?? 0, p.soLichHoanThanh,
    p.soLichDat ? p.soLichHoanThanh / p.soLichDat : null]), { 2: MONEY, 3: NUMBER, 4: NUMBER, 5: PERCENT });
  if (stats.bieuDoDoanhThu.length) {
    const end = revenue.rowCount;
    const total = revenue.addRow(['TỔNG KỲ']);
    for (const column of ['B', 'C', 'D']) {
      const result = stats.bieuDoDoanhThu.reduce((sum, point) => sum + (
        column === 'B' ? point.doanhThu : column === 'C' ? point.soLichDat ?? 0 : point.soLichHoanThanh
      ), 0);
      total.getCell(column).value = { formula: `SUM(${column}7:${column}${end})`, result };
    }
    const booked = stats.bieuDoDoanhThu.reduce((sum, p) => sum + (p.soLichDat ?? 0), 0);
    const completed = stats.bieuDoDoanhThu.reduce((sum, p) => sum + p.soLichHoanThanh, 0);
    total.getCell('E').value = { formula: `IF(C${total.number}=0,"",D${total.number}/C${total.number})`, result: booked ? completed / booked : '' };
    total.font = { bold: true, color: { argb: 'FF134E4A' } };
    total.height = 30;
    total.getCell('B').numFmt = MONEY;
    total.getCell('E').numFmt = PERCENT;
    revenue.pageSetup.printArea = `A1:E${total.number}`;
  }

  const treasury = sheet('03 Ngan quy', 'NGÂN QUỸ VÀ NGHĨA VỤ THANH TOÁN', ['Chỉ tiêu', 'Giá trị', 'Đơn vị', 'Phạm vi'], [40, 25, 15, 70],
    'Lọc theo kỳ sử dụng dòng tiền trong kỳ cho phần ví. Số liệu toàn thời gian dùng số dư hiện tại, cần đối soát với tài khoản ngân hàng.');
  rows(treasury, [
    ['Cọc tạm giữ', stats.quyTamGiuCoc, 'VND', 'Tiền cọc và nghĩa vụ xử lý theo API.'],
    ['Ví chủ trọ', stats.tongSoDuViChuTro, 'VND', 'Kỳ lọc dùng chênh lệch ghi có/ghi nợ, toàn thời gian dùng số dư hiện tại.'],
    ['Quỹ chờ rút', stats.quyChoRut, 'VND', 'Tiền đã giữ cho các lệnh rút chờ thanh toán.'],
    ['Quỹ luân chuyển', stats.tongQuyHeThong, 'VND', 'Cọc tạm giữ + ví chủ trọ + chờ rút.'],
    ['Tổng quỹ hệ thống tính toán', stats.tongQuyThucTe, 'VND', 'Quỹ luân chuyển + doanh thu theo API.'],
    ['Lệnh rút chờ duyệt', stats.soLenhRutChoDuyet, 'Lệnh', 'Số lệnh cần đối soát.'],
  ], { 2: MONEY });
  treasury.getCell('B12').numFmt = NUMBER;

  const f = stats.pheuChuyenDoi;
  const funnel = sheet('04 Chuyen doi', 'HIỆU QUẢ TIẾP CẬN VÀ CHUYỂN ĐỔI', ['Chỉ tiêu', 'Giá trị', 'Đơn vị', 'Định nghĩa'], [42, 22, 16, 68],
    'Chỉ số lịch đặt có cọc theo định nghĩa API có thể gồm phiếu chưa nộp tiền. Các bước tương tác có thể phát sinh từ nhiều nguồn truy cập.');
  rows(funnel, [
    ['Hiển thị gợi ý', f?.luotHienThiGoiY ?? null, 'Lượt', 'Lần phòng xuất hiện trong gợi ý.'],
    ['Tìm kiếm AI', f?.luotTimKiemAi ?? null, 'Lượt', 'Tìm kiếm bằng AI.'],
    ['Bấm gợi ý', f?.luotClickGoiY ?? null, 'Lượt', 'Bấm vào phòng từ gợi ý.'],
    ['Xem chi tiết', f?.luotXemChiTiet ?? null, 'Lượt', 'Lượt mở trang phòng.'],
    ['Xem tour 360', f?.luotXemTour360 ?? null, 'Lượt', 'Lượt xem tour.'],
    ['Yêu thích', f?.luotYeuThich ?? null, 'Lượt', 'Lưu phòng vào yêu thích.'],
    ['Lịch đặt có cọc', f?.soLichDatCoc ?? null, 'Lịch', 'Theo định nghĩa lịch đặt của API.'],
    ['Đã xem thực tế', f?.soLichDaXem ?? null, 'Lịch', 'Đã nhận lại cọc hoặc đã hoàn thành.'],
    ['Thuê hoàn thành', f?.soLichHoanThanh ?? null, 'Lịch', 'Cả hai bên xác nhận thuê.'],
    ['Lịch hủy', f?.soLichHuy ?? null, 'Lịch', 'Phiếu ở trạng thái hủy.'],
    ['Khách từ chối', f?.soLichKhachTuChoi ?? null, 'Lịch', 'Khách quyết định không thuê.'],
    ['Chủ trọ từ chối', f?.soLichChuTroTuChoi ?? null, 'Lịch', 'Chủ trọ quyết định không cho thuê.'],
    ['Vắng mặt', f?.soCaNoShow ?? null, 'Ca', 'Số ca theo cách nhận diện của API.'],
    ['Tỷ lệ bấm gợi ý', f ? f.ctrGoiYPercent / 100 : null, '%', 'Lượt bấm / lượt hiển thị.'],
    ['Tỷ lệ chốt từ đặt lịch', f ? f.tyLeChotTuDatLichPercent / 100 : null, '%', 'Lịch hoàn thành / lịch đặt có cọc.'],
    ['Tỷ lệ chốt từ xem thực tế', f ? f.tyLeChotTuXemThucTePercent / 100 : null, '%', 'Lịch hoàn thành / lịch đã xem.'],
  ], { 2: NUMBER });
  for (const row of [20, 21, 22]) funnel.getCell(`B${row}`).numFmt = PERCENT;

  const supply = sheet('05 Co cau phong', 'CƠ CẤU NGUỒN CUNG VÀ HIỆU QUẢ', ['Loại phòng', 'Tổng phòng', 'Đang hiển thị', 'Lượt xem', 'Lịch đặt', 'Hoàn thành', 'Doanh thu (VND)', 'Tỷ lệ chốt'], [30, 16, 18, 16, 16, 16, 26, 18],
    'Cơ cấu phòng, lượt xem và kết quả thuê theo số tổng hợp của API. Các dòng nguồn cung hiện tại có thể khác nhóm phòng đăng trong kỳ.');
  rows(supply, stats.coCauLoaiPhong.map((p) => [p.tenLoaiPhong, p.soLuong, p.soPhongDangHienThi ?? null,
    p.luotXem ?? null, p.soLichDat ?? null, p.soLichHoanThanh ?? null, p.doanhThuHoaHong ?? null,
    p.tyLeChot === undefined ? null : p.tyLeChot / 100]), { 2: NUMBER, 3: NUMBER, 4: NUMBER, 5: NUMBER, 6: NUMBER, 7: MONEY, 8: PERCENT });

  const ai = stats.tongQuanAiTracking;
  const aiSheet = sheet('06 Chi phi AI', 'CHI PHÍ VÀ HIỆU SUẤT AI', ['Chỉ tiêu', 'Giá trị', 'Đơn vị', 'Diễn giải'], [42, 24, 18, 65],
    'Chi phí AI là ước tính theo cấu hình giá. Phần còn lại sau AI chỉ trừ chi phí AI được ghi nhận, các chi phí vận hành khác cần bổ sung khi lập báo cáo tài chính.');
  rows(aiSheet, [
    ['Lượt gọi nhà cung cấp', ai?.tongLuotGoiProvider ?? null, 'Lượt', 'Lượt gọi Gemini.'],
    ['Xử lý nội bộ', ai?.tongLuotBypass ?? null, 'Lượt', 'Lượt xử lý không gọi provider.'],
    ['Tổng token', ai?.tongToken ?? null, 'Token', 'Theo nhật ký theo dõi AI.'],
    ['Chi phí AI ước tính', ai?.pricingConfigured ? ai.chiPhiUocTinhVnd : null, 'VND', ai?.pricingConfigured ? 'Đã có cấu hình giá.' : 'Chưa có cấu hình giá đầy đủ.'],
    ['Còn lại sau chi phí AI', ai?.pricingConfigured ? ai.bienLoiNhuanSauAiVnd : null, 'VND', 'Doanh thu trừ chi phí AI ước tính.'],
    ['Độ phủ vector', ai ? ai.vectorCoveragePercent / 100 : null, '%', 'Phòng có chỉ mục trên tập phòng được theo dõi.'],
    ['Tỷ lệ xử lý thành công', ai ? ai.tyLeThanhCongPercent / 100 : null, '%', 'Theo số liệu AI trong kỳ.'],
    ['Tìm kiếm ngữ nghĩa', ai?.semanticSearchCount ?? null, 'Lượt', 'Luồng tìm kiếm ngữ nghĩa.'],
    ['Tìm kiếm dự phòng', ai?.filteredFallbackCount ?? null, 'Lượt', 'Luồng lọc dự phòng.'],
    ['Tỷ lệ xử lý nội bộ', ai ? ai.tyLeTietKiemBypassPercent / 100 : null, '%', 'Tỷ lệ lượt được xử lý nội bộ.'],
    ['Chi phí AI trên doanh thu', ai?.pricingConfigured ? ai.tyLeChiPhiAiTrenDoanhThuPercent / 100 : null, '%', 'Theo chi phí và doanh thu trong kỳ.'],
    ['Chi phí ước tính USD', ai?.pricingConfigured ? ai.chiPhiUocTinhUsd : null, 'USD', 'Theo cấu hình đơn giá của hệ thống.'],
    ['Phòng được duyệt', ai?.totalApprovedRooms ?? null, 'Phòng', 'Tập phòng được theo dõi chỉ mục hiện tại.'],
    ['Phòng đã lập chỉ mục', ai?.indexedRooms ?? null, 'Phòng', 'Số phòng có vector hiện tại.'],
    ['Token dùng trong ngày', ai?.dailyTokensUsed ?? null, 'Token', 'Chỉ số hạn mức hiện tại.'],
    ['Hạn mức token ngày', ai?.dailyTokenLimit ?? null, 'Token', 'Theo cấu hình hệ thống.'],
    ['Tỷ lệ dùng hạn mức', ai ? ai.quotaUsagePercent / 100 : null, '%', 'Chỉ số hạn mức hiện tại.'],
  ], { 2: NUMBER });
  for (const row of [10, 11]) aiSheet.getCell(`B${row}`).numFmt = MONEY;
  for (const row of [12, 13, 16, 17, 23]) aiSheet.getCell(`B${row}`).numFmt = PERCENT;

  aiSheet.getCell('B18').numFmt = '#,##0.00';

  if (insight) {
    const analysis = sheet('07 Nhan dinh', 'NHẬN ĐỊNH VÀ HÀNH ĐỘNG', ['Nội dung', 'Ưu tiên', 'Chi tiết'], [35, 20, 100],
      `Nguồn nhận định ${insight.nguonPhanTich}. Nội dung được tạo cho đúng bộ lọc đang chọn.`);
    rows(analysis, [
      ['Tổng quan', '', insight.tongQuan], ['Doanh thu', '', insight.danhGiaDoanhThu],
      ['Ngân quỹ', '', insight.danhGiaNganKho], ['Loại phòng', '', insight.danhGiaLoaiPhong],
      ...insight.deXuatQuyetDinh.map((a) => [a.tieuDe, a.mucDoUuTien, a.moTa]),
    ]);
    analysis.eachRow((row, index) => { if (index >= 7) row.height = 84; });
  }
  return workbook;
}

export async function exportStatistics(
  stats: AdminStatisticsResponse, periodLabel: string, filename: string, insight?: AdminRevenueInsightResponse,
) {
  const workbook = await buildStatisticsWorkbook(stats, periodLabel, insight);
  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
