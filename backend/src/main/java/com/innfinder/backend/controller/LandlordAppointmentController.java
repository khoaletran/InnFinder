package com.innfinder.backend.controller;

import com.innfinder.backend.dto.appointment.AppointmentCancelRequest;
import com.innfinder.backend.dto.appointment.AppointmentDecisionRequest;
import com.innfinder.backend.dto.appointment.AppointmentResponse;
import com.innfinder.backend.dto.response.ApiResponse;
import com.innfinder.backend.exception.AppException;
import com.innfinder.backend.exception.ErrorCode;
import com.innfinder.backend.security.SecurityUtils;
import com.innfinder.backend.service.AppointmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/landlord/appointments")
@RequiredArgsConstructor
@Tag(name = "Appointment - Landlord", description = "APIs quản lý lịch hẹn dành riêng cho Chủ trọ")
public class LandlordAppointmentController {

    private final AppointmentService appointmentService;

    private String getCurrentUsername() {
        return SecurityUtils.getCurrentUsername();
    }

    @GetMapping
    @Operation(summary = "Chủ trọ xem danh sách khách hẹn xem các phòng của mình")
    public ApiResponse<List<AppointmentResponse>> layLichHenChoChuTro() {
        String username = getCurrentUsername();
        List<AppointmentResponse> response = appointmentService.layLichHenChoChuTro(username);
        return ApiResponse.ok(response, "Lấy danh sách lịch hẹn của chủ trọ thành công");
    }

    @GetMapping("/paged")
    @Operation(summary = "Chủ trọ xem danh sách khách hẹn có phân trang và lọc server-side (mới nhất trước)")
    public ApiResponse<org.springframework.data.domain.Page<AppointmentResponse>> layLichHenChoChuTroPaged(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) com.innfinder.backend.entity.enums.TrangThaiDatLich status,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate date,
            @RequestParam(required = false) String search) {
        String username = getCurrentUsername();
        return ApiResponse.ok(
                appointmentService.layLichHenChoChuTroPaged(username, page, size, status, date, search),
                "Lấy danh sách lịch hẹn của chủ trọ thành công");
    }

    @GetMapping("/status-counts")
    @Operation(summary = "Chủ trọ lấy số lượng lịch hẹn theo từng trạng thái")
    public ApiResponse<java.util.Map<String, Long>> laySoLuongLichHenTheoTrangThai() {
        return ApiResponse.ok(
                appointmentService.laySoLuongLichHenTheoTrangThaiChuTro(getCurrentUsername()),
                "Lấy thống kê trạng thái lịch hẹn thành công");
    }

    @PatchMapping("/{id}/confirm")
    @Operation(summary = "Chủ trọ xác nhận đồng ý lịch hẹn")
    public ApiResponse<String> xacNhanLichHen(@PathVariable("id") String maDatLich) {
        String username = getCurrentUsername();
        boolean success = appointmentService.xacNhanLichHen(maDatLich, username);
        if (!success) {
            throw new AppException(ErrorCode.APPOINTMENT_EXPIRED);
        }
        return ApiResponse.ok(null, "Xác nhận lịch hẹn thành công");
    }

    @PatchMapping("/{id}/reject")
    @Operation(summary = "Chủ trọ từ chối lịch hẹn (kèm lý do và hoàn cọc cho khách)")
    public ApiResponse<String> tuChoiLichHen(
            @PathVariable("id") String maDatLich,
            @Valid @RequestBody AppointmentCancelRequest request) {
        String username = getCurrentUsername();
        appointmentService.tuChoiLichHen(maDatLich, username, request);
        return ApiResponse.ok(null, "Từ chối lịch hẹn thành công");
    }

    @PatchMapping("/{id}/decision")
    @Operation(summary = "Chủ trọ đưa ra quyết định độc lập (Đồng ý cho thuê / Từ chối cho thuê)")
    public ApiResponse<AppointmentResponse> chuTroDuaRaQuyetDinh(
            @PathVariable("id") String maDatLich,
            @Valid @RequestBody AppointmentDecisionRequest request) {
        String username = getCurrentUsername();
        AppointmentResponse res = appointmentService.chuTroDuaRaQuyetDinh(maDatLich, username, request);
        return ApiResponse.ok(res, "Gửi quyết định cho thuê thành công");
    }

    @PatchMapping("/{id}/complete")
    @Operation(summary = "Chủ trọ xác nhận khách đã đến xem xong (Legacy)")
    @Deprecated
    public ApiResponse<String> hoanThanhLichHen(@PathVariable("id") String maDatLich) {
        String username = getCurrentUsername();
        appointmentService.hoanThanhLichHen(maDatLich, username);
        return ApiResponse.ok(null, "Xác nhận hoàn tất xem phòng thành công");
    }

    @PatchMapping("/{id}/cancel")
    @Operation(summary = "Chủ trọ hủy lịch hẹn hoặc xác nhận không thuê sau khi xem (hoàn cọc cho khách)")
    public ApiResponse<String> huyLichHen(
            @PathVariable("id") String maDatLich,
            @Valid @RequestBody AppointmentCancelRequest request) {
        String username = getCurrentUsername();
        appointmentService.huyLichHen(maDatLich, username, request);
        return ApiResponse.ok(null, "Đã cập nhật trạng thái không thuê phòng và hoàn cọc cho khách");
    }

    @PatchMapping("/{id}/no-show")
    @Operation(summary = "Chủ trọ báo cáo khách vắng mặt (No-show) sau giờ hẹn 30 phút")
    public ApiResponse<String> baoCaoNoShow(@PathVariable("id") String maDatLich) {
        String username = getCurrentUsername();
        appointmentService.baoCaoNoShow(maDatLich, username);
        return ApiResponse.ok(null, "Đã ghi nhận khách vắng mặt và bồi thường cọc thành công");
    }
}
