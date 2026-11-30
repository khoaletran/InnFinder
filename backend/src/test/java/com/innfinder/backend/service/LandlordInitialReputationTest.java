package com.innfinder.backend.service;

import com.innfinder.backend.entity.*;
import com.innfinder.backend.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class LandlordInitialReputationTest {
    private final AdminService service = mock(AdminService.class, CALLS_REAL_METHODS);

    @Test void newlyApprovedLandlordStartsAt80AndExistingScoreIsPreserved() {
        ReflectionTestUtils.setField(service, "nguoiDungRepository", mock(NguoiDungRepository.class));
        assertEquals(80, new ChuTro().getDiemUyTin());
        assertEquals(80, ChuTro.builder().build().getDiemUyTin());
        var requests = mock(YeuCauChuTroRepository.class);
        var landlords = mock(ChuTroRepository.class);
        var entityManager = mock(jakarta.persistence.EntityManager.class);
        ReflectionTestUtils.setField(service, "yeuCauChuTroRepository", requests);
        ReflectionTestUtils.setField(service, "chuTroRepository", landlords);
        ReflectionTestUtils.setField(service, "entityManager", entityManager);
        ReflectionTestUtils.setField(service, "taiKhoanNganHangRepository", mock(TaiKhoanNganHangRepository.class));
        var user = NguoiDung.builder().maNguoiDung("ND001").tenDangNhap("landlord").build();
        var request = YeuCauChuTro.builder().maYeuCau("YC001").nguoiDung(user)
                .trangThai(com.innfinder.backend.entity.enums.TrangThaiYeuCauChuTro.CHO_DUYET).build();
        when(requests.findById("YC001")).thenReturn(Optional.of(request));
        when(requests.save(request)).thenReturn(request);
        service.approveLandlordRequest("YC001");
        var created = org.mockito.ArgumentCaptor.forClass(ChuTro.class);
        verify(entityManager).persist(created.capture());
        assertEquals(80, created.getValue().getDiemUyTin());
        var existing = ChuTro.builder().diemUyTin(91).build();
        when(landlords.findById("ND001")).thenReturn(Optional.of(existing));
        request.setTrangThai(com.innfinder.backend.entity.enums.TrangThaiYeuCauChuTro.CHO_DUYET);
        service.approveLandlordRequest("YC001");
        assertEquals(91, existing.getDiemUyTin());
        verify(entityManager, times(1)).persist(any());
    }
}
