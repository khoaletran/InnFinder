package com.innfinder.backend.controller;

import com.innfinder.backend.config.TestDepositAccess;
import com.innfinder.backend.dto.appointment.AppointmentCancelRequest;
import com.innfinder.backend.dto.appointment.AppointmentCreateRequest;
import com.innfinder.backend.dto.appointment.AppointmentDecisionRequest;
import com.innfinder.backend.dto.appointment.AppointmentResponse;
import com.innfinder.backend.dto.appointment.BookedSlotsResponse;
import com.innfinder.backend.dto.appointment.DepositStatusResponse;
import com.innfinder.backend.dto.response.ApiResponse;
import com.innfinder.backend.exception.AppException;
import com.innfinder.backend.exception.ErrorCode;
import com.innfinder.backend.security.SecurityUtils;
import com.innfinder.backend.service.AppointmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.innfinder.backend.service.BankingWebhookService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/appointments")
@RequiredArgsConstructor
@Tag(name = "Appointment - Customer", description = "APIs đặt lịch và quản lý lịch hẹn dành cho Khách hàng")
public class AppointmentController {

    private final AppointmentService appointmentService;
    private final BankingWebhookService bankingWebhookService;
    private final TestDepositAccess testDepositAccess;

    private String getCurrentUsername() {
        return SecurityUtils.getCurrentUsername();
    }

    @GetMapping("/booked-slots")
    @Operation(summary = "Lấy danh sách các khung giờ đang có khách đặt của một phòng trong ngày")
    public ApiResponse<BookedSlotsResponse> layKhungGioDaDat(
            @RequestParam("maPhongTro") String maPhongTro,
            @RequestParam("date") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        BookedSlotsResponse res = appointmentService.layKhungGioDaDat(maPhongTro, date);
        return ApiResponse.ok(res, "Lấy danh sách khung giờ đã đặt thành công");
    }

    @PostMapping
    @Operation(summary = "Khách đặt lịch xem phòng trọ (chờ chủ trọ xác nhận)")
    public ApiResponse<AppointmentResponse> taoDatLich(@Valid @RequestBody AppointmentCreateRequest request) {
        String username = getCurrentUsername();
        AppointmentResponse response = appointmentService.taoDatLich(username, request);
        return ApiResponse.ok(response, "Đặt lịch xem phòng thành công");
    }

    @GetMapping("/my-appointments")
    @Operation(summary = "Khách hàng xem danh sách các lịch hẹn của mình")
    public ApiResponse<List<AppointmentResponse>> layLichHenCuaToi() {
        String username = getCurrentUsername();
        List<AppointmentResponse> response = appointmentService.layLichHenCuaToi(username);
        return ApiResponse.ok(response, "Lấy danh sách lịch hẹn thành công");
    }

    @GetMapping("/my-appointments/paged")
    @Operation(summary = "Khách hàng xem danh sách lịch hẹn có phân trang (mới nhất trước)")
    public ApiResponse<org.springframework.data.domain.Slice<AppointmentResponse>> layLichHenCuaToiPaged(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        String username = getCurrentUsername();
        return ApiResponse.ok(appointmentService.layLichHenCuaToiPaged(username, page, size), "Lấy danh sách lịch hẹn thành công");
    }

    @PatchMapping("/{id}/cancel")
    @Operation(summary = "Hủy lịch hẹn xem phòng (kèm lý do hủy)")
    public ApiResponse<String> huyLichHen(
            @PathVariable("id") String maDatLich,
            @Valid @RequestBody AppointmentCancelRequest request) {
        String username = getCurrentUsername();
        appointmentService.huyLichHen(maDatLich, username, request);
        return ApiResponse.ok(null, "Hủy lịch hẹn thành công");
    }

    @PostMapping("/{id}/pay-deposit")
    @Operation(summary = "Kiểm tra tiền cọc đã được ngân hàng xác nhận")
    public ApiResponse<String> nopTienCoc(@PathVariable("id") String maDatLich) {
        String username = getCurrentUsername();
        appointmentService.nopTienCoc(maDatLich, username);
        return ApiResponse.ok(null, "Nộp tiền cọc giữ chân thành công");
    }

    @PostMapping("/{id}/test-deposit")
    @Operation(summary = "Ghi nhận cọc thử nghiệm khi bật chế độ test")
    public ApiResponse<String> giaLapNopCoc(@PathVariable("id") String maDatLich, HttpServletRequest request) {
        if (!testDepositAccess.isAllowed(request)) {
            throw new AppException(ErrorCode.ACCESS_DENIED);
        }
        bankingWebhookService.xuLyCocThuNghiem(maDatLich, getCurrentUsername());
        return ApiResponse.ok(null, "Đã ghi nhận cọc thử nghiệm");
    }

    @GetMapping("/{id}/deposit-status")
    @Operation(summary = "Kiểm tra nhanh trạng thái cọc của lịch hẹn (Polling realtime)")
    public ApiResponse<DepositStatusResponse> kiemTraTrangThaiCoc(
            @PathVariable("id") String maDatLich, HttpServletRequest request) {
        DepositStatusResponse res = appointmentService.kiemTraTrangThaiCoc(maDatLich);
        res.setChoPhepGiaLap(testDepositAccess.isAllowed(request));
        return ApiResponse.ok(res, "Lấy trạng thái nộp cọc thành công");
    }

    @PatchMapping("/{id}/confirm-received-deposit")
    @Operation(summary = "Khách hàng xác nhận đã nhận lại cọc từ Chủ trọ ngoài đời thực")
    public ApiResponse<AppointmentResponse> khachHangXacNhanDaNhanCoc(@PathVariable("id") String maDatLich) {
        String username = getCurrentUsername();
        AppointmentResponse res = appointmentService.khachHangXacNhanDaNhanCoc(maDatLich, username);
        return ApiResponse.ok(res, "Xác nhận đã nhận lại cọc thành công");
    }

    @PatchMapping("/{id}/decision")
    @Operation(summary = "Khách hàng đưa ra quyết định độc lập (Thuê / Không thuê)")
    public ApiResponse<AppointmentResponse> khachHangDuaRaQuyetDinh(
            @PathVariable("id") String maDatLich,
            @Valid @RequestBody AppointmentDecisionRequest request) {
        String username = getCurrentUsername();
        AppointmentResponse res = appointmentService.khachHangDuaRaQuyetDinh(maDatLich, username, request);
        return ApiResponse.ok(res, "Gửi quyết định thuê phòng thành công");
    }

    @PatchMapping("/{id}/confirm-rental")
    @Operation(summary = "Khách hàng xác nhận đồng ý thuê phòng sau khi xem thực tế (Legacy)")
    @Deprecated
    public ApiResponse<String> khachHangXacNhanThue(@PathVariable("id") String maDatLich) {
        String username = getCurrentUsername();
        appointmentService.khachHangXacNhanThue(maDatLich, username);
        return ApiResponse.ok(null, "Xác nhận thuê phòng thành công");
    }

    @PostMapping("/{id}/report-landlord-noshow")
    @Operation(summary = "Khách hàng báo cáo Chủ trọ vắng mặt (No-show) sau giờ hẹn 30 phút")
    public ApiResponse<String> khachBaoCaoNoShow(@PathVariable("id") String maDatLich) {
        String username = getCurrentUsername();
        appointmentService.khachBaoCaoNoShow(maDatLich, username);
        return ApiResponse.ok(null, "Đã ghi nhận báo cáo chủ trọ vắng mặt. Yêu cầu hoàn cọc đang được xử lý.");
    }

    @PostMapping("/{id}/request-refund")
    @Operation(summary = "Khách hàng gửi yêu cầu hoàn cọc hoặc cập nhật STK nhận hoàn cọc cho lịch hẹn")
    public ApiResponse<String> khachYeuCauHoanCoc(
            @PathVariable("id") String maDatLich,
            @Valid @RequestBody com.innfinder.backend.dto.appointment.RetryRefundRequest request) {
        String username = getCurrentUsername();
        appointmentService.khachYeuCauHoanCoc(maDatLich, username, request);
        return ApiResponse.ok(null, "Đã gửi yêu cầu hoàn cọc. Ban Quản Trị sẽ đối soát và chuyển khoản.");
    }
}
