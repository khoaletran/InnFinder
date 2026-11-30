package com.innfinder.backend.dto.appointment;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.innfinder.backend.entity.HinhAnh;
import com.innfinder.backend.entity.PhieuDatLich;
import com.innfinder.backend.entity.enums.TrangThaiDatLich;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AppointmentResponse {
    private String maDatLich;
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime ngayHen;
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime thoiGianDat;
    private TrangThaiDatLich trangThai;
    private Long coc;
    private Long phiThu;
    private Boolean daNhanLaiCoc;
    private Boolean khachHangDongY;
    private Boolean chuTroDongY;
    private String liDoHuy;
    private Boolean daNopCoc;

    // Tiến độ hoàn tiền (nếu có giao dịch hoàn cọc khi hủy lịch)
    private String maGiaoDichHoanCoc;
    private String trangThaiHoanCoc;
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime thoiGianHoanCoc;
    private String lyDoTuChoiHoanCoc;

    // Thông tin tóm tắt phòng trọ để hiển thị trên thẻ card
    private String maPhongTro;
    private String diaChiPhong;
    private Long giaThue;
    private String tieuDePhong;
    private String hinhAnh;
    private Double viDoPhong;
    private Double kinhDoPhong;

    // Thông tin khách hàng
    private String maKhachHang;
    private String tenKhachHang;
    private String sdtKhachHang;
    private String emailKhachHang;

    // Thông tin chủ trọ
    private String maChuTro;
    private String tenChuTro;
    private String sdtChuTro;

    /**
     * Hàm tiện ích chuyển đổi từ Entity sang Response DTO (mặc định chưa nộp cọc hoặc null)
     */
    public static AppointmentResponse fromEntity(PhieuDatLich entity) {
        return fromEntity(entity, false);
    }

    /**
     * Hàm tiện ích chuyển đổi từ Entity sang Response DTO kèm trạng thái đã nộp cọc
     */
    public static AppointmentResponse fromEntity(PhieuDatLich entity, Boolean daNopCoc) {
        return fromEntityInternal(entity, daNopCoc, null, false);
    }

    public static AppointmentResponse fromEntity(
            PhieuDatLich entity, Boolean daNopCoc, String preloadedAnhDaiDien) {
        return fromEntityInternal(entity, daNopCoc, preloadedAnhDaiDien, true);
    }

    private static AppointmentResponse fromEntityInternal(
            PhieuDatLich entity, Boolean daNopCoc, String preloadedAnhDaiDien, boolean usePreloaded) {
        if (entity == null) return null;
        var builder = AppointmentResponse.builder()
                .maDatLich(entity.getMaDatLich())
                .ngayHen(entity.getNgayHen())
                .thoiGianDat(entity.getThoiGianDat())
                .trangThai(entity.getTrangThai())
                .coc(entity.getCoc())
                .phiThu(entity.getPhiThu())
                .daNhanLaiCoc(entity.getDaNhanLaiCoc())
                .khachHangDongY(entity.getKhachHangDongY())
                .chuTroDongY(entity.getChuTroDongY())
                .liDoHuy(entity.getLiDoHuy())
                .daNopCoc(daNopCoc);

        // Lấy thông tin khách hàng nếu có
        if (entity.getKhachHang() != null) {
            String tenHienThi = (entity.getKhachHang().getHoVaTen() != null && !entity.getKhachHang().getHoVaTen().isBlank())
                    ? entity.getKhachHang().getHoVaTen()
                    : entity.getKhachHang().getTenDangNhap();
            builder.maKhachHang(entity.getKhachHang().getMaNguoiDung())
                    .tenKhachHang(tenHienThi)
                    .sdtKhachHang(entity.getKhachHang().getSdt())
                    .emailKhachHang(entity.getKhachHang().getEmail());
        }

        // Lấy thông tin phòng trọ và chủ trọ nếu có
        if (entity.getPhongTro() != null) {
            builder.maPhongTro(entity.getPhongTro().getMaPhongTro())
                    .diaChiPhong(entity.getPhongTro().getDiaChi())
                    .giaThue(entity.getPhongTro().getGiaThue())
                    .viDoPhong(parseCoordinate(entity.getPhongTro().getViDo()))
                    .kinhDoPhong(parseCoordinate(entity.getPhongTro().getKinhDo()));

            // Tóm tắt tiêu đề phòng
            if (entity.getPhongTro().getMoTa() != null && !entity.getPhongTro().getMoTa().isBlank()) {
                String moTa = entity.getPhongTro().getMoTa();
                builder.tieuDePhong(moTa.length() > 50 ? moTa.substring(0, 50) + "..." : moTa);
            } else {
                builder.tieuDePhong("Phòng trọ mã #" + entity.getPhongTro().getMaPhongTro());
            }

            // Lấy URL ảnh đại diện hoặc ảnh đầu tiên
            if (usePreloaded) {
                if (preloadedAnhDaiDien != null) {
                    builder.hinhAnh(preloadedAnhDaiDien);
                }
            } else if (entity.getPhongTro().getHinhAnh() != null && !entity.getPhongTro().getHinhAnh().isEmpty()) {
                String anhDaiDien = entity.getPhongTro().getHinhAnh().stream()
                        .filter(HinhAnh::getLaDaiDien)
                        .map(HinhAnh::getUrl)
                        .findFirst()
                        .orElse(entity.getPhongTro().getHinhAnh().get(0).getUrl());
                builder.hinhAnh(anhDaiDien);
            }

            // Lấy thông tin chủ trọ
            if (entity.getPhongTro().getChuPhongTro() != null &&
                    entity.getPhongTro().getChuPhongTro().getNguoiDung() != null) {
                var chuTroUser = entity.getPhongTro().getChuPhongTro().getNguoiDung();
                builder.maChuTro(chuTroUser.getMaNguoiDung())
                        .tenChuTro(chuTroUser.getTenDangNhap())
                        .sdtChuTro(chuTroUser.getSdt());
            }
        }
        return builder.build();
    }

    private static Double parseCoordinate(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return Double.parseDouble(raw.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public void setThongTinHoanCoc(com.innfinder.backend.entity.GiaoDich gd) {
        if (gd != null) {
            this.maGiaoDichHoanCoc = gd.getMaGiaoDich();
            this.trangThaiHoanCoc = gd.getTrangThai() != null ? gd.getTrangThai().name() : null;
            this.thoiGianHoanCoc = gd.getNgayGiaoDich();
            if (gd.getTrangThai() == com.innfinder.backend.entity.enums.TrangThaiGD.THAT_BAI && gd.getNoiDung() != null) {
                String nd = gd.getNoiDung();
                int idxReason = nd.indexOf("- Lý do: ");
                if (idxReason >= 0) {
                    this.lyDoTuChoiHoanCoc = nd.substring(idxReason + 9).replace("]", "").trim();
                } else {
                    int idx = nd.indexOf("[TỪ CHỐI");
                    if (idx >= 0) {
                        this.lyDoTuChoiHoanCoc = nd.substring(idx).replace("[", "").replace("]", "").trim();
                    } else {
                        this.lyDoTuChoiHoanCoc = nd;
                    }
                }
            }
        }
    }
}