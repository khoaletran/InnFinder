/*
 * @ (#) RoomSummaryResponse.java    1.0     11/5/2026
 *
 *Copyright (c) 2026 IUH. All rights reserved
 */

package com.innfinder.backend.dto.room;

/*
 * @description:
 * @author: Nha Tran Quoc
 * @version: 1.0
 * @created: 11/5/2026 9:51 PM
 */
import com.innfinder.backend.entity.GiaNuoc;
import com.innfinder.backend.entity.HinhAnh;
import com.innfinder.backend.entity.PhongTro;
import com.innfinder.backend.entity.enums.TrangThaiPhongTro;
import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoomSummaryResponse {
    private String maPhongTro;
    private String diaChi;
    private boolean tamAn;
    private Long giaThue;
    private Long cocPhong;
    private Long giaDien;
    private GiaNuoc giaNuoc;
    private Integer dienTich;
    private Integer soNguoi;
    private String maLpt;
    private String tenLoaiPhong;
    private String anhDaiDien;
    private String kinhDo;
    private String viDo;
    private Integer diemUyTinChuTro;
    private LocalDateTime thoiGianDang;
    private TrangThaiPhongTro trangThai;

    public static RoomSummaryResponse fromEntity(PhongTro entity) {
        return fromEntityInternal(entity, null, false);
    }

    public static RoomSummaryResponse fromEntity(PhongTro entity, String preloadedAnhDaiDien) {
        return fromEntityInternal(entity, preloadedAnhDaiDien, true);
    }

    private static RoomSummaryResponse fromEntityInternal(
            PhongTro entity, String preloadedAnhDaiDien, boolean usePreloaded) {
        if (entity == null) return null;
        String anhDaiDienUrl = preloadedAnhDaiDien;
        if (!usePreloaded && entity.getHinhAnh() != null && !entity.getHinhAnh().isEmpty()) {
            anhDaiDienUrl = entity.getHinhAnh().stream()
                    .filter(img -> Boolean.TRUE.equals(img.getLaDaiDien()))
                    .map(HinhAnh::getUrl)
                    .findFirst()
                    .orElse(entity.getHinhAnh().get(0).getUrl());
        }
        String tenLpt = entity.getLoaiPhong() != null ? entity.getLoaiPhong().getTenLoaiPhongTro() : null;
        String maLptStr = entity.getLoaiPhong() != null ? entity.getLoaiPhong().getMaLpt() : null;
        Integer uyTin = entity.getChuPhongTro() != null ? entity.getChuPhongTro().getDiemUyTin() : 100;
        return RoomSummaryResponse.builder()
                .maPhongTro(entity.getMaPhongTro())
                .diaChi(entity.getDiaChi())
                .tamAn(entity.isTamAn())
                .giaThue(entity.getGiaThue())
                .cocPhong(entity.getCocPhong())
                .giaDien(entity.getGiaDien() != null ? entity.getGiaDien() : 0L)
                .giaNuoc(entity.getGiaNuoc() != null ? entity.getGiaNuoc() : new GiaNuoc())
                .dienTich(entity.getDienTich())
                .soNguoi(entity.getSoNguoi())
                .maLpt(maLptStr)
                .tenLoaiPhong(tenLpt)
                .anhDaiDien(anhDaiDienUrl)
                .kinhDo(entity.getKinhDo())
                .viDo(entity.getViDo())
                .diemUyTinChuTro(uyTin)
                .thoiGianDang(entity.getThoiGianDang())
                .trangThai(entity.getTrangThai())
                .build();
    }
}
