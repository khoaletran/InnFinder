package com.innfinder.backend.service;

import com.innfinder.backend.dto.request.CategoryUpdateRequest;
import com.innfinder.backend.dto.request.RoomTypeCreateRequest;
import com.innfinder.backend.dto.room.AmenityResponse;
import com.innfinder.backend.dto.room.CategoryResponse;
import com.innfinder.backend.entity.Coc;
import com.innfinder.backend.entity.LoaiPhongTro;
import com.innfinder.backend.entity.PhiThu;
import com.innfinder.backend.entity.TienIch;
import com.innfinder.backend.exception.AppException;
import com.innfinder.backend.exception.ErrorCode;
import com.innfinder.backend.repository.*;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminCategoryManagementTest {

    @Mock private PhongTroRepository phongTroRepository;
    @Mock private NguoiDungRepository nguoiDungRepository;
    @Mock private PhieuDatLichRepository phieuDatLichRepository;
    @Mock private YeuCauChuTroRepository yeuCauChuTroRepository;
    @Mock private ChuTroRepository chuTroRepository;
    @Mock private TaiKhoanNganHangRepository taiKhoanNganHangRepository;
    @Mock private GiaoDichRepository giaoDichRepository;
    @Mock private LoaiPhongTroRepository loaiPhongTroRepository;
    @Mock private CocRepository cocRepository;
    @Mock private PhiThuRepository phiThuRepository;
    @Mock private TienIchRepository tienIchRepository;
    @Mock private TransactionService transactionService;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private EntityManager entityManager;

    @InjectMocks
    private AdminService adminService;

    @Test
    void createRoomType_generatesCodeAndDefaultDepositFee() {
        when(loaiPhongTroRepository.existsByTenLoaiPhongTroIgnoreCase("Nhà nguyên căn")).thenReturn(false);
        when(loaiPhongTroRepository.findMaxMaLpt()).thenReturn("LPT003");
        when(cocRepository.findMaxMaCoc()).thenReturn("COC003");
        when(phiThuRepository.findMaxMaPhiThu()).thenReturn("PT003");

        when(loaiPhongTroRepository.save(any(LoaiPhongTro.class))).thenAnswer(inv -> inv.getArgument(0));
        when(cocRepository.save(any(Coc.class))).thenAnswer(inv -> inv.getArgument(0));
        when(phiThuRepository.save(any(PhiThu.class))).thenAnswer(inv -> inv.getArgument(0));

        RoomTypeCreateRequest req = RoomTypeCreateRequest.builder()
                .ten("Nhà nguyên căn")
                .moTa("Nhà riêng 2 tầng")
                .soTienCoc(500_000)
                .phiThu(50_000)
                .build();

        CategoryResponse res = adminService.createRoomType(req);

        assertEquals("LPT004", res.getMaLpt());
        assertEquals("Nhà nguyên căn", res.getTenLoaiPhongTro());
        assertEquals(500_000, res.getSoTienCoc());
        assertEquals(50_000, res.getPhiThu());
    }

    @Test
    void createRoomType_duplicateName_throwsRoomTypeExisted() {
        when(loaiPhongTroRepository.existsByTenLoaiPhongTroIgnoreCase("Phòng trọ khép kín")).thenReturn(true);

        RoomTypeCreateRequest req = RoomTypeCreateRequest.builder().ten("Phòng trọ khép kín").build();

        AppException ex = assertThrows(AppException.class, () -> adminService.createRoomType(req));
        assertEquals(ErrorCode.ROOM_TYPE_EXISTED, ex.getErrorCode());
        verify(loaiPhongTroRepository, never()).save(any());
    }

    @Test
    void deleteRoomType_inUse_throwsRoomTypeInUse() {
        LoaiPhongTro lpt = LoaiPhongTro.builder().maLpt("LPT002").tenLoaiPhongTro("Khép kín").build();
        when(loaiPhongTroRepository.findByIdForUpdate("LPT002")).thenReturn(Optional.of(lpt));
        when(phongTroRepository.existsByLoaiPhong_MaLpt("LPT002")).thenReturn(true);

        AppException ex = assertThrows(AppException.class, () -> adminService.deleteRoomType("LPT002"));
        assertEquals(ErrorCode.ROOM_TYPE_IN_USE, ex.getErrorCode());
        verify(loaiPhongTroRepository, never()).delete(any());
    }

    @Test
    void deleteRoomType_unused_deletesSuccessfully() {
        LoaiPhongTro lpt = LoaiPhongTro.builder().maLpt("LPT004").tenLoaiPhongTro("Nhà nguyên căn").build();
        when(loaiPhongTroRepository.findByIdForUpdate("LPT004")).thenReturn(Optional.of(lpt));
        when(phongTroRepository.existsByLoaiPhong_MaLpt("LPT004")).thenReturn(false);

        adminService.deleteRoomType("LPT004");

        verify(loaiPhongTroRepository).delete(lpt);
    }

    @Test
    void createAmenity_generatesCodeAndSaves() {
        when(tienIchRepository.existsByTenTienIchIgnoreCase("Ban công riêng")).thenReturn(false);
        when(tienIchRepository.findMaxMaTienIch()).thenReturn("TI0006");
        when(tienIchRepository.save(any(TienIch.class))).thenAnswer(inv -> inv.getArgument(0));

        CategoryUpdateRequest req = CategoryUpdateRequest.builder()
                .ten("Ban công riêng")
                .moTa("Thoáng mát")
                .build();

        AmenityResponse res = adminService.createAmenity(req);

        assertEquals("TI0007", res.getMaTienIch());
        assertEquals("Ban công riêng", res.getTenTienIch());
    }

    @Test
    void deleteAmenity_inUse_throwsAmenityInUse() {
        TienIch ti = TienIch.builder().maTienIch("TI0001").tenTienIch("Wifi").build();
        when(tienIchRepository.findById("TI0001")).thenReturn(Optional.of(ti));
        when(phongTroRepository.existsByDsTienIch_MaTienIch("TI0001")).thenReturn(true);

        AppException ex = assertThrows(AppException.class, () -> adminService.deleteAmenity("TI0001"));
        assertEquals(ErrorCode.AMENITY_IN_USE, ex.getErrorCode());
        verify(tienIchRepository, never()).delete(any());
    }

    @Test
    void deleteAmenity_unused_deletesSuccessfully() {
        TienIch ti = TienIch.builder().maTienIch("TI0007").tenTienIch("Ban công riêng").build();
        when(tienIchRepository.findById("TI0007")).thenReturn(Optional.of(ti));
        when(phongTroRepository.existsByDsTienIch_MaTienIch("TI0007")).thenReturn(false);

        adminService.deleteAmenity("TI0007");

        verify(tienIchRepository).delete(ti);
    }
}
