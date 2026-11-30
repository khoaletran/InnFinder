package com.innfinder.backend.service;

import com.innfinder.backend.dto.room.RoomCreateRequest;
import com.innfinder.backend.dto.user.LandlordUpgradeRequest;
import com.innfinder.backend.entity.ChuTro;
import com.innfinder.backend.entity.LoaiPhongTro;
import com.innfinder.backend.entity.NguoiDung;
import com.innfinder.backend.entity.PhongTro;
import com.innfinder.backend.entity.YeuCauChuTro;
import com.innfinder.backend.repository.*;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class IdGenerationAndWebhookRegexTest {

    @AfterEach
    void clearSecurity() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void bankingWebhookExtractsStrict12DigitCodesWithRequiredPrefix() {
        BankingWebhookService webhookService = new BankingWebhookService(
                mock(PhieuDatLichRepository.class),
                mock(GiaoDichRepository.class),
                mock(TransactionService.class)
        );

        assertEquals("DL202611280001", webhookService.extractMaDatLich("Chuyen khoan IFCOC202611280001"));
        assertEquals("DL202611280002", webhookService.extractMaDatLich("Coc DL202611280002"));
        assertNull(webhookService.extractMaDatLich("Chuyen khoan IFCOC20261119001"));
        assertNull(webhookService.extractMaDatLich("Chuyen khoan IFCOC2026112800019"));
        assertNull(webhookService.extractMaDatLich("Noi dung 202611280003"));

        assertEquals("GD202611280001", webhookService.extractMaGiaoDich("Rut tien GD202611280001"));
        assertNull(webhookService.extractMaGiaoDich("Hoan coc GD20261122001"));
        assertNull(webhookService.extractMaGiaoDich("Rut tien GD2026112800015"));
    }

    @Test
    void transactionServiceGeneratesFourDigitSuffixAndHandlesLegacyMaxId() {
        GiaoDichRepository gdRepo = mock(GiaoDichRepository.class);
        TransactionService txService = new TransactionService(
                gdRepo,
                mock(NguoiDungRepository.class),
                mock(ChuTroRepository.class),
                mock(TaiKhoanNganHangRepository.class)
        );

        String today = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String prefix = "GD" + today;

        when(gdRepo.findMaxMaGiaoDichByPrefix(prefix)).thenReturn(null);
        when(gdRepo.existsById(anyString())).thenReturn(false);
        assertEquals(prefix + "0001", txService.generateMaGiaoDich());

        when(gdRepo.findMaxMaGiaoDichByPrefix(prefix)).thenReturn(prefix + "005");
        assertEquals(prefix + "0006", txService.generateMaGiaoDich());

        when(gdRepo.findMaxMaGiaoDichByPrefix(prefix)).thenReturn(prefix + "0999");
        assertEquals(prefix + "1000", txService.generateMaGiaoDich());
    }

    @Test
    void roomServiceGeneratesSequential14CharRoomCode() {
        PhongTroRepository roomRepo = mock(PhongTroRepository.class);
        LoaiPhongTroRepository lptRepo = mock(LoaiPhongTroRepository.class);
        TienIchRepository tiRepo = mock(TienIchRepository.class);
        ChuTroRepository chuTroRepo = mock(ChuTroRepository.class);
        CloudinaryService cloudinaryService = mock(CloudinaryService.class);

        RoomService roomService = new RoomService(roomRepo, lptRepo, tiRepo, chuTroRepo, cloudinaryService, org.mockito.Mockito.mock(RoomAccessService.class));

        NguoiDung user = NguoiDung.builder().maNguoiDung("ND281120260001").tenDangNhap("chutro").chuTro(true).build();
        ChuTro landlord = ChuTro.builder().maChuTro("ND281120260001").nguoiDung(user).diemUyTin(100).soDu(0L).build();
        LoaiPhongTro lpt = LoaiPhongTro.builder().maLpt("LPT001").tenLoaiPhongTro("Phòng trọ").build();

        String prefix = "PT" + LocalDate.now().format(DateTimeFormatter.ofPattern("ddMMyyyy"));
        when(chuTroRepo.findByNguoiDung_TenDangNhap("chutro")).thenReturn(Optional.of(landlord));
        when(lptRepo.findById("LPT001")).thenReturn(Optional.of(lpt));
        when(roomRepo.findMaxMaPhongTroByPrefix(prefix)).thenReturn(prefix + "0009");
        when(roomRepo.existsById(anyString())).thenReturn(false);
        when(roomRepo.save(any(PhongTro.class))).thenAnswer(inv -> inv.getArgument(0));

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("chutro", null, List.of())
        );

        RoomCreateRequest req = new RoomCreateRequest();
        req.setMaLpt("LPT001");
        req.setGiaThue(3_000_000L);
        req.setDienTich(20);
        req.setSoNguoi(2);
        req.setDiaChi("Hà Nội");
        req.setKinhDo("105.8");
        req.setViDo("21.0");
        req.setCoc(3_000_000L);
        req.setHinhAnhUrls(List.of("https://res.cloudinary.com/demo/image/upload/sample.jpg"));

        var res = roomService.createRoomFromJson(req);
        assertEquals(prefix + "0010", res.getMaPhongTro());
        assertTrue(res.getMaPhongTro().matches("^PT\\d{12}$"));
    }

    @Test
    void userServiceGeneratesUniqueSequentialLandlordRequestCode() {
        NguoiDungRepository ndRepo = mock(NguoiDungRepository.class);
        TaiKhoanNganHangRepository tkRepo = mock(TaiKhoanNganHangRepository.class);
        YeuCauChuTroRepository ycRepo = mock(YeuCauChuTroRepository.class);
        UserService userService = new UserService(ndRepo, tkRepo, ycRepo, mock(PasswordEncoder.class));

        NguoiDung user = NguoiDung.builder().maNguoiDung("ND281120260002").tenDangNhap("khach").chuTro(false).build();
        String prefix = "YC" + LocalDate.now().format(DateTimeFormatter.ofPattern("ddMMyyyy"));

        when(ndRepo.findByTenDangNhap("khach")).thenReturn(Optional.of(user));
        when(ycRepo.existsByNguoiDung_MaNguoiDungAndTrangThai(eq("ND281120260002"), any())).thenReturn(false);
        when(ycRepo.findMaxMaYeuCauByPrefix(prefix)).thenReturn(null);
        when(ycRepo.existsById(prefix + "0001")).thenReturn(true);
        when(ycRepo.existsById(prefix + "0002")).thenReturn(false);
        when(ycRepo.save(any(YeuCauChuTro.class))).thenAnswer(inv -> inv.getArgument(0));

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("khach", null, List.of())
        );

        LandlordUpgradeRequest req = new LandlordUpgradeRequest();
        req.setCccd("001202012345");
        req.setAnhCccdTruoc("https://res.cloudinary.com/demo/image/upload/front.jpg");
        req.setAnhCccdSau("https://res.cloudinary.com/demo/image/upload/back.jpg");
        req.setTenNganHang("Vietcombank");
        req.setSoTaiKhoan("1012345678");
        req.setTenChuTaiKhoan("NGUYEN VAN A");

        userService.requestUpgradeToLandlord(req);

        verify(ycRepo).save(argThat(yc -> (prefix + "0002").equals(yc.getMaYeuCau())
                && yc.getMaYeuCau().matches("^YC\\d{8}\\d{4,6}$")));
    }
}
