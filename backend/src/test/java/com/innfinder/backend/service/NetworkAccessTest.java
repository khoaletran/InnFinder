package com.innfinder.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.innfinder.backend.entity.*;
import com.innfinder.backend.entity.enums.*;
import com.innfinder.backend.exception.*;
import com.innfinder.backend.repository.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class NetworkAccessTest {
    private final PhieuDatLichRepository bookings = mock(PhieuDatLichRepository.class);
    private final PhongTroRepository rooms = mock(PhongTroRepository.class);
    private final PhongTroTour360Repository tours = mock(PhongTroTour360Repository.class);
    private final RoomAccessService access = new RoomAccessService(bookings);
    private final ChuTro owner = ChuTro.builder().nguoiDung(NguoiDung.builder().tenDangNhap("owner").build()).build();
    private final PhongTro room = PhongTro.builder().maPhongTro("PT301120260001").chuPhongTro(owner)
            .trangThai(TrangThaiPhongTro.DA_DUYET).build();
    private final RoomService service = new RoomService(rooms, mock(LoaiPhongTroRepository.class),
            mock(TienIchRepository.class), mock(ChuTroRepository.class), mock(CloudinaryService.class), access);
    private final Tour360Service tourService = new Tour360Service(tours, rooms,
            mock(ChuTroRepository.class), mock(CloudinaryService.class), new ObjectMapper(), access);

    @AfterEach void clear() { SecurityContextHolder.clearContext(); }
    private void login(String name, String role) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                name, null, List.of(new SimpleGrantedAuthority("ROLE_" + role))));
    }
    private void notFound(Runnable action) {
        assertEquals(ErrorCode.ROOM_NOT_FOUND, assertThrows(AppException.class, action::run).getErrorCode());
    }
    @Test void hiddenRoomAndTourDenyAnonymousAndUnrelatedUsers() {
        room.setTamAn(true);
        when(rooms.findByMaPhongTro(room.getMaPhongTro())).thenReturn(Optional.of(room));
        when(tours.findById("tour")).thenReturn(Optional.of(PhongTroTour360.builder()
                .maTour("tour").phongTro(room).chuTro(owner).build()));
        notFound(() -> service.getRoomDetail(room.getMaPhongTro()));
        notFound(() -> tourService.getTourById("tour"));
        notFound(() -> tourService.getRoomTour(room.getMaPhongTro()));
        login("stranger", "KHACH_HANG");
        notFound(() -> service.getRoomDetail(room.getMaPhongTro()));
        notFound(() -> tourService.getTourById("tour"));
    }
    @Test void publicRoomsAreVisibleButPendingCancelledAndPenalizedRoomsAreRestricted() {
        access.requireViewAccess(room);
        for (var status : List.of(TrangThaiPhongTro.CHO_DUYET, TrangThaiPhongTro.HUY, TrangThaiPhongTro.HOAN_THANH)) {
            room.setTrangThai(status);
            notFound(() -> access.requireViewAccess(room));
        }
        room.setTrangThai(TrangThaiPhongTro.DA_DUYET);
        owner.getNguoiDung().setTrangThaiKhoa(true);
        notFound(() -> access.requireViewAccess(room));
    }
    @Test void ownerAdminAndConfirmedCustomerKeepAccessToPrivateRoom() {
        room.setTrangThai(TrangThaiPhongTro.HOAN_THANH);
        login("owner", "KHACH_HANG");
        access.requireViewAccess(room);
        login("admin", "QUAN_TRI");
        access.requireViewAccess(room);
        login("tenant", "KHACH_HANG");
        when(bookings.existsByPhongTro_MaPhongTroAndKhachHang_TenDangNhapAndTrangThaiIn(
                room.getMaPhongTro(), "tenant", List.of(TrangThaiDatLich.XAC_NHAN, TrangThaiDatLich.HOAN_THANH)))
                .thenReturn(true);
        access.requireViewAccess(room);
    }
    @Test void depositStatusRejectsOutsiderBeforeExpirationCanChangeTheBooking() {
        var booking = PhieuDatLich.builder().maDatLich("DL1").phongTro(room)
                .khachHang(NguoiDung.builder().tenDangNhap("tenant").build()).build();
        when(bookings.findById("DL1")).thenReturn(Optional.of(booking));
        var appointments = new AppointmentService(bookings, mock(NguoiDungRepository.class), rooms,
                mock(ChuTroRepository.class), mock(TransactionService.class), mock(GiaoDichRepository.class),
                mock(TaiKhoanNganHangRepository.class));
        login("stranger", "KHACH_HANG");
        assertEquals(ErrorCode.ACCESS_DENIED,
                assertThrows(AppException.class, () -> appointments.kiemTraTrangThaiCoc("DL1")).getErrorCode());
        verify(bookings, never()).save(any());
    }
    @Test void depositStatusAllowsOnlyItsParticipantsAndAdmin() {
        var booking = PhieuDatLich.builder().maDatLich("DL1").phongTro(room).coc(0L)
                .trangThai(TrangThaiDatLich.HOAN_THANH)
                .thoiGianDat(java.time.LocalDateTime.now().minusDays(2))
                .ngayHen(java.time.LocalDateTime.now().minusDays(1))
                .khachHang(NguoiDung.builder().tenDangNhap("tenant").build()).build();
        when(bookings.findById("DL1")).thenReturn(Optional.of(booking));
        var appointments = new AppointmentService(bookings, mock(NguoiDungRepository.class), rooms,
                mock(ChuTroRepository.class), mock(TransactionService.class), mock(GiaoDichRepository.class),
                mock(TaiKhoanNganHangRepository.class));
        assertEquals(ErrorCode.UNAUTHENTICATED,
                assertThrows(AppException.class, () -> appointments.kiemTraTrangThaiCoc("DL1")).getErrorCode());
        for (String username : List.of("tenant", "owner", "admin")) {
            login(username, "admin".equals(username) ? "QUAN_TRI" : "KHACH_HANG");
            assertEquals("DL1", appointments.kiemTraTrangThaiCoc("DL1").getMaDatLich());
        }
    }
}
