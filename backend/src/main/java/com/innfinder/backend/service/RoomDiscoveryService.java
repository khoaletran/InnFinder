package com.innfinder.backend.service;

import com.innfinder.backend.dto.room.RoomDetailResponse;
import com.innfinder.backend.dto.room.RoomFilterRequest;
import com.innfinder.backend.dto.room.RoomSummaryResponse;
import com.innfinder.backend.entity.NguoiDung;
import com.innfinder.backend.entity.PhongTro;
import com.innfinder.backend.entity.TienIch;
import com.innfinder.backend.entity.enums.TrangThaiPhongTro;
import com.innfinder.backend.repository.NguoiDungRepository;
import com.innfinder.backend.repository.PhongTroRepository;
import com.innfinder.backend.repository.specification.PhongTroSpecification;
import com.innfinder.backend.security.SecurityUtils;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Materialize public data inside a short transaction before calling an external AI API. */
@Service
@RequiredArgsConstructor
public class RoomDiscoveryService {
    private final PhongTroRepository repository;

    @Autowired(required = false)
    private NguoiDungRepository nguoiDungRepository;

    public record Document(RoomSummaryResponse summary, RoomDetailResponse detail, String text) {}

    public record RoommateLinkedRoom(
            String maPhongTro,
            String maLpt,
            String tenLoaiPhong,
            Integer dienTich,
            Integer soNguoi,
            String diaChi,
            Long giaDien,
            Long giaNuoc,
            Boolean nuocTheoNguoi,
            Set<String> amenityIds,
            List<String> amenityNames,
            boolean landlordPenalized) {}

    public static boolean isLandlordPenalized(PhongTro room) {
        if (room == null) return false;
        if (room.getTrangThai() == TrangThaiPhongTro.HUY) return true;
        if (room.getChuPhongTro() == null) return false;
        if (room.getChuPhongTro().isDangTamAn()) return true;
        return room.getChuPhongTro().getNguoiDung() != null
                && Boolean.TRUE.equals(room.getChuPhongTro().getNguoiDung().getTrangThaiKhoa());
    }

    public static boolean isPubliclyVisible(PhongTro room) {
        return room != null
                && room.getTrangThai() == TrangThaiPhongTro.DA_DUYET
                && !room.isTamAn()
                && !isLandlordPenalized(room);
    }

    @Transactional(readOnly = true)
    public List<Document> find(RoomFilterRequest filter) {
        return repository.findAll(
                PhongTroSpecification.buildFilter(filter),
                PageRequest.of(0, 100, Sort.by(Sort.Direction.DESC, "thoiGianDang"))
        ).getContent().stream().map(this::document).toList();
    }

    @Transactional(readOnly = true)
    public List<Document> findInIds(RoomFilterRequest filter, Collection<String> allowedIds) {
        if (allowedIds == null || allowedIds.isEmpty()) return List.of();
        Specification<PhongTro> spec = PhongTroSpecification.buildFilter(filter)
                .and((root, query, cb) -> root.get("maPhongTro").in(allowedIds));
        return repository.findAll(
                spec,
                PageRequest.of(0, 100, Sort.by(Sort.Direction.DESC, "thoiGianDang"))
        ).getContent().stream().map(this::document).toList();
    }

    @Transactional(readOnly = true)
    public List<String> findCurrentUserFavoriteIds() {
        String username = SecurityUtils.getCurrentUsername();
        if (username == null || nguoiDungRepository == null) return List.of();
        NguoiDung user = nguoiDungRepository.findByTenDangNhap(username).orElse(null);
        if (user == null || user.getDsPhongYeuThich() == null || user.getDsPhongYeuThich().isEmpty()) {
            return List.of();
        }
        return user.getDsPhongYeuThich().stream()
                .map(PhongTro::getMaPhongTro)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
    }

    @Transactional(readOnly = true)
    public Map<String, RoommateLinkedRoom> findLinkedRoomsForRoommates(Collection<String> roomIds) {
        if (roomIds == null || roomIds.isEmpty()) return Map.of();
        List<String> distinctIds = roomIds.stream()
                .filter(id -> id != null && !id.isBlank())
                .distinct()
                .toList();
        if (distinctIds.isEmpty()) return Map.of();
        Map<String, RoommateLinkedRoom> result = new HashMap<>();
        for (PhongTro room : repository.findByMaPhongTroIn(distinctIds)) {
            if (room == null || room.getMaPhongTro() == null) continue;
            Set<String> amenityIds = room.getDsTienIch() == null
                    ? Set.of()
                    : room.getDsTienIch().stream()
                            .map(TienIch::getMaTienIch)
                            .filter(Objects::nonNull)
                            .collect(Collectors.toCollection(LinkedHashSet::new));
            List<String> amenityNames = room.getDsTienIch() == null
                    ? List.of()
                    : room.getDsTienIch().stream()
                            .map(TienIch::getTenTienIch)
                            .filter(Objects::nonNull)
                            .toList();
            String maLpt = room.getLoaiPhong() == null ? null : room.getLoaiPhong().getMaLpt();
            String tenLoaiPhong = room.getLoaiPhong() == null ? null : room.getLoaiPhong().getTenLoaiPhongTro();
            Long waterPrice = room.getGiaNuoc() == null ? null : room.getGiaNuoc().getGia();
            Boolean waterByPerson = room.getGiaNuoc() == null ? null : room.getGiaNuoc().getTheoNguoi();
            result.put(room.getMaPhongTro(), new RoommateLinkedRoom(
                    room.getMaPhongTro(),
                    maLpt,
                    tenLoaiPhong,
                    room.getDienTich(),
                    room.getSoNguoi(),
                    room.getDiaChi(),
                    room.getGiaDien(),
                    waterPrice,
                    waterByPerson,
                    amenityIds,
                    amenityNames,
                    isLandlordPenalized(room)));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<Document> findByIds(List<String> ids) {
        if (ids.isEmpty()) return List.of();
        return repository.findByMaPhongTroIn(ids).stream()
                .filter(RoomDiscoveryService::isPubliclyVisible)
                .map(this::document).toList();
    }

    // Used only as private preference features; callers must never return these documents as candidates.
    @Transactional(readOnly = true)
    public List<Document> findPreferenceSeeds(List<String> ids) {
        return ids.isEmpty() ? List.of() : repository.findByMaPhongTroIn(ids).stream().map(this::document).toList();
    }

    @Transactional(readOnly = true)
    public List<Document> findRecommendationCandidates() {
        return findByIds(repository.findRecommendationIds(PageRequest.of(0, 500)));
    }

    private Document document(PhongTro room) {
        RoomDetailResponse detail = RoomDetailResponse.fromEntity(room);
        String amenities = detail.getDsTienIch().stream().map(a -> a.getTenTienIch()).sorted()
                .collect(java.util.stream.Collectors.joining(", "));
        String electricityText = (room.getGiaDien() != null && room.getGiaDien() > 0)
                ? room.getGiaDien() + " VNĐ/kWh"
                : "Thỏa thuận";
        String waterText = (room.getGiaNuoc() != null && room.getGiaNuoc().getGia() != null && room.getGiaNuoc().getGia() > 0)
                ? room.getGiaNuoc().getGia() + (Boolean.TRUE.equals(room.getGiaNuoc().getTheoNguoi()) ? " VNĐ/người" : " VNĐ/m³")
                : "Thỏa thuận";
        String text = "Loại phòng: " + detail.getLoaiPhong().getTenLoaiPhongTro()
                + ". Địa chỉ: " + room.getDiaChi() + ". Giá thuê: " + room.getGiaThue()
                + " VNĐ/tháng. Giá điện: " + electricityText + ". Giá nước: " + waterText
                + ". Diện tích: " + room.getDienTich() + " m². Sức chứa: " + room.getSoNguoi()
                + " người. Tiện ích: " + amenities + ". Mô tả: " + (room.getMoTa() == null ? "" : room.getMoTa());
        return new Document(RoomSummaryResponse.fromEntity(room), detail, text);
    }
}
