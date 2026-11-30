package com.innfinder.backend.service;

import com.innfinder.backend.entity.ChuTro;
import com.innfinder.backend.entity.PhongTro;
import com.innfinder.backend.entity.enums.TrangThaiDatLich;
import com.innfinder.backend.exception.AppException;
import com.innfinder.backend.exception.ErrorCode;
import com.innfinder.backend.repository.PhieuDatLichRepository;
import com.innfinder.backend.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RoomAccessService {
    private final PhieuDatLichRepository appointments;

    public boolean isOwnerOrAdmin(ChuTro owner) {
        String username = SecurityUtils.getCurrentUsername();
        if (username == null) return false;
        var auth = SecurityContextHolder.getContext().getAuthentication();
        return auth.getAuthorities().stream().anyMatch(a -> "ROLE_QUAN_TRI".equals(a.getAuthority()))
                || (owner != null && owner.getNguoiDung() != null
                && username.equals(owner.getNguoiDung().getTenDangNhap()));
    }

    public void requireViewAccess(PhongTro room) {
        if (room == null) throw new AppException(ErrorCode.ROOM_NOT_FOUND);
        if (RoomDiscoveryService.isPubliclyVisible(room) || isOwnerOrAdmin(room.getChuPhongTro())) return;
        String username = SecurityUtils.getCurrentUsername();
        // Customers retain access to their confirmed viewing and rental history.
        if (username != null && appointments.existsByPhongTro_MaPhongTroAndKhachHang_TenDangNhapAndTrangThaiIn(
                room.getMaPhongTro(), username, List.of(TrangThaiDatLich.XAC_NHAN, TrangThaiDatLich.HOAN_THANH))) return;
        throw new AppException(ErrorCode.ROOM_NOT_FOUND);
    }
}
