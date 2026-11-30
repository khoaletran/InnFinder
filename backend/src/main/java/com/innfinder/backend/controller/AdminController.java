package com.innfinder.backend.controller;

import com.innfinder.backend.dto.landlord.LandlordReputationSummaryDTO;
import com.innfinder.backend.dto.request.AdminReputationAdjustRequest;
import com.innfinder.backend.dto.request.CategoryUpdateRequest;
import com.innfinder.backend.dto.request.AdminCreateSupportTicketDTO;
import com.innfinder.backend.dto.request.ComplaintResolveDTO;
import com.innfinder.backend.dto.request.CreateAdminRequest;
import com.innfinder.backend.dto.request.RejectLandlordRequestDTO;
import com.innfinder.backend.dto.request.RejectRoomRequestDTO;
import com.innfinder.backend.dto.request.RoomTypeCreateRequest;
import com.innfinder.backend.dto.request.UpdateDepositFeeRequest;
import com.innfinder.backend.dto.response.*;
import com.innfinder.backend.dto.room.AmenityResponse;
import com.innfinder.backend.dto.room.CategoryResponse;
import com.innfinder.backend.dto.roommate.RoommateDtos;
import com.innfinder.backend.security.SecurityUtils;
import com.innfinder.backend.service.AdminInsightService;
import com.innfinder.backend.service.AdminService;
import com.innfinder.backend.service.ComplaintService;
import com.innfinder.backend.service.ReputationService;
import com.innfinder.backend.service.RoommateService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Tag(name = "Admin Controller", description = "Các API quản trị hệ thống: duyệt bài, quản lý người dùng, xử lý khiếu nại, thống kê và ngân khố")
public class AdminController {

    private final AdminService adminService;
    private final AdminInsightService adminInsightService;
    private final ComplaintService complaintService;
    private final ReputationService reputationService;
    private final RoommateService roommateService;

    @GetMapping("/rooms/counts")
    @Operation(summary = "Lấy số lượng bài đăng phòng trọ theo từng trạng thái (cached 45s)")
    public ResponseEntity<ApiResponse<java.util.Map<com.innfinder.backend.entity.enums.TrangThaiPhongTro, Long>>> getRoomStatusCounts() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getRoomStatusCounts(), "Lấy thống kê trạng thái phòng trọ thành công"));
    }

    @GetMapping("/rooms/paged")
    @Operation(summary = "Lấy danh sách bài đăng phòng trọ có phân trang")
    public ResponseEntity<ApiResponse<AdminRoomPageResponseDTO>> getAllRoomsPaged(
            @RequestParam(required = false) com.innfinder.backend.entity.enums.TrangThaiPhongTro trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size,
            @RequestParam(defaultValue = "true") boolean includeCounts) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.clamp(size, 1, 100));
        return ResponseEntity.ok(ApiResponse.ok(adminService.getRoomsPaged(trangThai, pageable, includeCounts), "Lấy danh sách phòng trọ phân trang thành công"));
    }

    @GetMapping("/rooms/pending")
    @Operation(summary = "Lấy danh sách các bài đăng phòng trọ đang chờ kiểm duyệt")
    public ResponseEntity<ApiResponse<List<RoomResponseDTO>>> getPendingRooms() {
        List<RoomResponseDTO> result = adminService.getPendingRooms();
        return ResponseEntity.ok(ApiResponse.ok(result, "Lấy danh sách phòng chờ duyệt thành công"));
    }

    @PatchMapping("/rooms/{id}/approve")
    @Operation(summary = "Phê duyệt bài đăng phòng trọ")
    public ResponseEntity<ApiResponse<RoomResponseDTO>> approveRoom(@PathVariable String id) {
        RoomResponseDTO result = adminService.approveRoom(id);
        return ResponseEntity.ok(ApiResponse.ok(result, "Phê duyệt bài đăng phòng trọ thành công"));
    }

    @PatchMapping("/rooms/{id}/reject")
    @Operation(summary = "Từ chối bài đăng phòng trọ kèm lý do")
    public ResponseEntity<ApiResponse<RoomResponseDTO>> rejectRoom(@PathVariable String id, @RequestBody(required = false) RejectRoomRequestDTO request) {
        RoomResponseDTO result = adminService.rejectRoom(id, request);
        return ResponseEntity.ok(ApiResponse.ok(result, "Từ chối duyệt bài đăng phòng trọ thành công"));
    }

    @PatchMapping("/rooms/{id}/hide")
    @Operation(summary = "Hậu kiểm: ẩn bài đăng phòng trọ đang hiển thị kèm lý do")
    public ResponseEntity<ApiResponse<RoomResponseDTO>> hideRoom(
            @PathVariable String id,
            @RequestBody(required = false) RejectRoomRequestDTO request) {
        RoomResponseDTO result = adminService.hideRoom(id, request);
        return ResponseEntity.ok(ApiResponse.ok(result, "Đã ẩn bài đăng phòng trọ"));
    }

    @DeleteMapping("/rooms/{id}")
    @Operation(summary = "Hậu kiểm: xóa bài đăng phòng trọ (hoặc gỡ khỏi tìm kiếm nếu đã có lịch hẹn/đánh giá)")
    public ResponseEntity<ApiResponse<RoomResponseDTO>> deleteRoom(
            @PathVariable String id,
            @RequestParam(required = false) String lyDo) {
        RoomResponseDTO result = adminService.deleteRoom(id, lyDo);
        return ResponseEntity.ok(ApiResponse.ok(result, "Đã xóa/gỡ bài đăng phòng trọ thành công"));
    }

    @GetMapping("/users")
    @Operation(summary = "Lấy danh sách tất cả tài khoản người dùng")
    public ResponseEntity<ApiResponse<Page<UserResponseDTO>>> searchUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<UserResponseDTO> result = adminService.searchUsers(keyword, pageable);
        return ResponseEntity.ok(ApiResponse.ok(result, "Tra cứu danh sách người dùng thành công"));
    }

    @GetMapping("/users/{id}")
    @Operation(summary = "Xem chi tiết thông tin một người dùng theo mã")
    public ResponseEntity<ApiResponse<UserResponseDTO>> getUserById(@PathVariable String id) {
        UserResponseDTO result = adminService.getUserById(id);
        return ResponseEntity.ok(ApiResponse.ok(result, "Lấy thông tin người dùng thành công"));
    }

    @GetMapping("/users/{id}/detail")
    @Operation(summary = "Xem toàn bộ hồ sơ chi tiết người dùng (thông tin, ngân hàng, giao dịch, lịch hẹn/hóa đơn, phòng cho thuê)")
    public ResponseEntity<ApiResponse<AdminUserDetailResponseDTO>> getUserDetail(@PathVariable String id) {
        AdminUserDetailResponseDTO result = adminService.getUserDetail(id);
        return ResponseEntity.ok(ApiResponse.ok(result, "Lấy hồ sơ chi tiết người dùng thành công"));
    }

    @PatchMapping("/users/{id}/toggle-lock")
    @Operation(summary = "Khóa hoặc mở khóa tài khoản người dùng")
    public ResponseEntity<ApiResponse<UserResponseDTO>> toggleLockUser(@PathVariable String id) {
        UserResponseDTO result = adminService.toggleLockUser(id);
        String msg = Boolean.TRUE.equals(result.getTrangThaiKhoa())
                ? "Khóa tài khoản người dùng thành công"
                : "Mở khóa tài khoản người dùng thành công";
        return ResponseEntity.ok(ApiResponse.ok(result, msg));
    }

    @PostMapping("/users/{id}/reputation")
    @Operation(summary = "Admin điều chỉnh điểm uy tín hoặc gỡ tạm ẩn bài đăng cho Chủ trọ")
    public ResponseEntity<ApiResponse<LandlordReputationSummaryDTO>> adjustLandlordReputation(
            @PathVariable String id,
            @Valid @RequestBody AdminReputationAdjustRequest request) {
        String adminUsername = SecurityUtils.getCurrentUsername();
        LandlordReputationSummaryDTO result = reputationService.adjustByAdmin(id, request, adminUsername);
        return ResponseEntity.ok(ApiResponse.ok(result, "Điều chỉnh điểm uy tín Chủ trọ thành công"));
    }

    @PostMapping("/admins")
    @Operation(summary = "Tạo tài khoản Quản trị viên mới (yêu cầu xác thực lại mật khẩu Admin hiện tại)")
    public ResponseEntity<ApiResponse<UserResponseDTO>> createAdmin(@Valid @RequestBody CreateAdminRequest request) {
        UserResponseDTO result = adminService.createAdmin(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(result, "Tạo tài khoản Quản trị viên mới thành công"));
    }

    @PostMapping("/users/{id}/reset-password")
    @Operation(summary = "Admin đặt lại mật khẩu cho tài khoản người dùng")
    public ResponseEntity<ApiResponse<String>> resetUserPassword(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body) {
        String matKhauMoi = (body != null && body.get("matKhauMoi") != null && !body.get("matKhauMoi").isBlank())
                ? body.get("matKhauMoi").trim()
                : "InnFinder@2026";
        adminService.resetUserPassword(id, matKhauMoi);
        return ResponseEntity.ok(ApiResponse.ok(null, "Đặt lại mật khẩu thành công"));
    }

    @GetMapping("/complaints")
    @Operation(summary = "Admin xem danh sách toàn bộ khiếu nại trong hệ thống")
    public ResponseEntity<ApiResponse<List<ComplaintResponseDTO>>> getAllComplaints() {
        List<ComplaintResponseDTO> result = complaintService.getAllComplaints();
        return ResponseEntity.ok(ApiResponse.ok(result, "Lấy danh sách khiếu nại thành công"));
    }

    @GetMapping("/complaints/paged")
    @Operation(summary = "Admin xem danh sách khiếu nại có phân trang (ưu tiên chờ duyệt & mức độ)")
    public ResponseEntity<ApiResponse<Page<ComplaintResponseDTO>>> getAllComplaintsPaged(
            @RequestParam(required = false) com.innfinder.backend.entity.enums.TrangThaiKhieuNai trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                complaintService.getAllComplaintsPaged(trangThai, page, size),
                "Lấy danh sách khiếu nại phân trang thành công"
        ));
    }

    @GetMapping("/complaints/{id}")
    @Operation(summary = "Admin xem chi tiết một khiếu nại kèm lịch hẹn liên quan")
    public ResponseEntity<ApiResponse<ComplaintResponseDTO>> getComplaintById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(
                complaintService.getComplaintById(id),
                "Lấy chi tiết khiếu nại thành công"
        ));
    }

    @PostMapping("/complaints/support-ticket")
    @Operation(summary = "Admin tạo phiếu hỗ trợ khách hàng (có thể kèm yêu cầu hoàn cọc)")
    public ResponseEntity<ApiResponse<ComplaintResponseDTO>> createSupportTicket(
            @Valid @RequestBody AdminCreateSupportTicketDTO request) {
        ComplaintResponseDTO result = complaintService.createSupportTicketByAdmin(
                SecurityUtils.getCurrentUsername(),
                request
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(result, "Tạo phiếu hỗ trợ khách hàng thành công"));
    }

    @PatchMapping("/complaints/{id}/resolve")
    @Operation(summary = "Admin cập nhật tiến trình hoặc giải quyết khiếu nại")
    public ResponseEntity<ApiResponse<ComplaintResponseDTO>> resolveComplaint(
            @PathVariable String id,
            @Valid @RequestBody ComplaintResolveDTO request) {
        ComplaintResponseDTO result = complaintService.resolveComplaint(id, request);
        return ResponseEntity.ok(ApiResponse.ok(result, "Cập nhật xử lý khiếu nại thành công"));
    }

    @GetMapping("/statistics")
    @Operation(summary = "Thống kê tổng quan số liệu hệ thống & Ngân khố trung tâm (hỗ trợ lọc theo ngày/tháng/năm)")
    public ResponseEntity<ApiResponse<AdminStatisticsResponseDTO>> getStatistics(
            @RequestParam(required = false) Integer day,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        AdminStatisticsResponseDTO result = adminService.getStatistics(day, month, year);
        return ResponseEntity.ok(ApiResponse.ok(result, "Lấy thống kê số liệu thành công"));
    }

    @PostMapping("/statistics/insights")
    @Operation(summary = "Phân tích biến động biểu đồ doanh thu bằng AI & đề xuất quyết định cho Admin")
    public ResponseEntity<ApiResponse<AdminRevenueInsightResponseDTO>> generateRevenueInsights(
            @RequestParam(required = false) Integer day,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        AdminRevenueInsightResponseDTO result = adminInsightService.generateInsights(day, month, year);
        return ResponseEntity.ok(ApiResponse.ok(result, "Phân tích doanh thu và đề xuất quyết định thành công"));
    }

    // ==========================================
    // QUẢN LÝ GIAO DỊCH & DUYỆT RÚT TIỀN (NGÂN KHỐ)
    // ==========================================

    @GetMapping("/appointments")
    @Operation(summary = "Admin tra cứu lịch xem phòng theo mã hẹn, mã phòng, mã người thuê, mã chủ trọ hoặc SĐT 2 bên")
    public ResponseEntity<ApiResponse<List<AdminAppointmentResponseDTO>>> getAllAppointments(
            @RequestParam(required = false) String keyword) {
        List<AdminAppointmentResponseDTO> result = adminService.getAllAppointments(keyword);
        return ResponseEntity.ok(ApiResponse.ok(result, "Lấy danh sách lịch xem phòng thành công"));
    }

    @GetMapping("/appointments/paged")
    @Operation(summary = "Admin xem danh sách lịch xem phòng có phân trang (mới nhất trước)")
    public ResponseEntity<ApiResponse<Page<AdminAppointmentResponseDTO>>> getAppointmentsPaged(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) com.innfinder.backend.entity.enums.TrangThaiDatLich trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.getAppointmentsPaged(keyword, trangThai, page, size),
                "Lấy danh sách lịch xem phòng phân trang thành công"
        ));
    }

    @GetMapping("/reviews/counts")
    @Operation(summary = "Lấy số lượng đánh giá theo từng mức sao (cached 45s)")
    public ResponseEntity<ApiResponse<java.util.Map<String, Long>>> getReviewStarCounts() {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.getReviewStarCounts(),
                "Lấy thống kê đánh giá theo sao thành công"
        ));
    }

    @GetMapping("/reviews/paged")
    @Operation(summary = "Admin xem danh sách đánh giá phòng có phân trang (lọc theo số sao)")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> getReviewsPaged(
            @RequestParam(required = false) Integer diem,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size,
            @RequestParam(defaultValue = "true") boolean includeCounts) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.getReviewsPaged(diem, page, size, includeCounts),
                "Lấy danh sách đánh giá phân trang thành công"
        ));
    }

    @GetMapping("/reviews/rooms/search")
    @Operation(summary = "Admin tra cứu phòng theo mã phòng hoặc thông tin chủ trọ để quản lý đánh giá")
    public ResponseEntity<ApiResponse<List<java.util.Map<String, Object>>>> searchRoomsForReviewModeration(
            @RequestParam String keyword) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.searchRoomsForReviewModeration(keyword),
                "Tra cứu phòng trọ thành công"
        ));
    }

    @GetMapping("/reviews/rooms/{roomId}")
    @Operation(summary = "Admin xem toàn bộ thông tin phòng trọ và danh sách đánh giá của phòng đó")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> getRoomReviewsDetailForAdmin(
            @PathVariable String roomId) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.getRoomReviewsDetailForAdmin(roomId),
                "Lấy thông tin phòng và đánh giá thành công"
        ));
    }

    @GetMapping("/transactions/counts")
    @Operation(summary = "Lấy số lượng giao dịch Admin theo từng trạng thái (cached 45s)")
    public ResponseEntity<ApiResponse<java.util.Map<com.innfinder.backend.entity.enums.TrangThaiGD, Long>>> getTransactionStatusCounts(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "ALL") String filterType) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.getTransactionStatusCounts(keyword, filterType),
                "Lấy thống kê trạng thái giao dịch thành công"
        ));
    }

    @GetMapping("/transactions/paged")
    @Operation(summary = "Lấy danh sách giao dịch Admin có phân trang và đếm theo trạng thái")
    public ResponseEntity<ApiResponse<AdminTransactionPageResponseDTO>> getTransactionsPaged(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "ALL") String filterType,
            @RequestParam(required = false) com.innfinder.backend.entity.enums.TrangThaiGD trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "true") boolean includeCounts) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.clamp(size, 1, 100));
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.getTransactionsPaged(keyword, filterType, trangThai, pageable, includeCounts),
                "Lấy danh sách giao dịch phân trang thành công"
        ));
    }

    @GetMapping("/transactions/{id}")
    @Operation(summary = "Xem chi tiết một giao dịch theo mã")
    public ResponseEntity<ApiResponse<AdminTransactionResponseDTO>> getTransactionById(@PathVariable String id) {
        AdminTransactionResponseDTO result = adminService.getTransactionById(id);
        return ResponseEntity.ok(ApiResponse.ok(result, "Lấy chi tiết giao dịch thành công"));
    }

    @PatchMapping("/transactions/{id}/approve")
    @Operation(summary = "Admin duyệt chuyển tiền cho yêu cầu rút tiền hoặc hoàn cọc")
    public ResponseEntity<ApiResponse<AdminTransactionResponseDTO>> approveTransaction(@PathVariable String id,
            @Valid @RequestBody(required = false) com.innfinder.backend.dto.request.BankTransferConfirmationRequest request) {
        String adminUsername = SecurityUtils.getCurrentUsername();
        AdminTransactionResponseDTO result = adminService.approveTransaction(id, adminUsername, request == null ? null : request.getMaThamChieuNganHang());
        return ResponseEntity.ok(ApiResponse.ok(result, "Duyệt yêu cầu chuyển tiền thành công"));
    }

    @PatchMapping("/transactions/{id}/reject")
    @Operation(summary = "Admin từ chối yêu cầu rút tiền (hoàn lại số dư ví cho Chủ trọ)")
    public ResponseEntity<ApiResponse<AdminTransactionResponseDTO>> rejectTransaction(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body) {
        String adminUsername = SecurityUtils.getCurrentUsername();
        String lyDo = body != null ? body.get("lyDo") : null;
        AdminTransactionResponseDTO result = adminService.rejectTransaction(id, adminUsername, lyDo);
        return ResponseEntity.ok(ApiResponse.ok(result, "Từ chối yêu cầu rút tiền thành công"));
    }

    // ==========================================
    // QUẢN LÝ ĐƠN ĐĂNG KÝ LÀM CHỦ TRỌ
    // ==========================================

    @GetMapping("/landlord-requests")
    @Operation(summary = "Lấy danh sách các đơn đăng ký/nâng cấp lên Chủ trọ")
    public ResponseEntity<ApiResponse<List<LandlordRequestResponseDTO>>> getLandlordRequests() {
        List<LandlordRequestResponseDTO> result = adminService.getLandlordRequests();
        return ResponseEntity.ok(ApiResponse.ok(result, "Lấy danh sách đơn đăng ký chủ trọ thành công"));
    }

    @GetMapping("/landlord-requests/paged")
    @Operation(summary = "Admin xem đơn đăng ký Chủ trọ có phân trang")
    public ResponseEntity<ApiResponse<Page<LandlordRequestResponseDTO>>> getLandlordRequestsPaged(
            @RequestParam(required = false) com.innfinder.backend.entity.enums.TrangThaiYeuCauChuTro trangThai,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.getLandlordRequestsPaged(trangThai, page, size),
                "Lấy danh sách đơn đăng ký chủ trọ phân trang thành công"
        ));
    }

    @GetMapping("/landlord-requests/{id}")
    @Operation(summary = "Xem chi tiết một đơn đăng ký làm Chủ trọ")
    public ResponseEntity<ApiResponse<LandlordRequestResponseDTO>> getLandlordRequestById(@PathVariable String id) {
        LandlordRequestResponseDTO result = adminService.getLandlordRequestById(id);
        return ResponseEntity.ok(ApiResponse.ok(result, "Lấy thông tin chi tiết đơn đăng ký thành công"));
    }

    @PatchMapping("/landlord-requests/{id}/approve")
    @Operation(summary = "Phê duyệt đơn đăng ký làm Chủ trọ")
    public ResponseEntity<ApiResponse<LandlordRequestResponseDTO>> approveLandlordRequest(@PathVariable String id) {
        LandlordRequestResponseDTO result = adminService.approveLandlordRequest(id);
        return ResponseEntity.ok(ApiResponse.ok(result, "Duyệt đơn đăng ký chủ trọ thành công"));
    }

    @PatchMapping("/landlord-requests/{id}/reject")
    @Operation(summary = "Từ chối đơn đăng ký làm Chủ trọ kèm lý do")
    public ResponseEntity<ApiResponse<LandlordRequestResponseDTO>> rejectLandlordRequest(
            @PathVariable String id,
            @Valid @RequestBody(required = false) RejectLandlordRequestDTO request) {
        LandlordRequestResponseDTO result = adminService.rejectLandlordRequest(id, request);
        return ResponseEntity.ok(ApiResponse.ok(result, "Từ chối đơn đăng ký chủ trọ thành công"));
    }

    // ==========================================
    // QUẢN LÝ BIỂU PHÍ CỌC & HOA HỒNG SÀN THEO LOẠI PHÒNG
    // ==========================================

    @GetMapping("/room-types/deposit-fees")
    @Operation(summary = "Admin lấy danh sách loại phòng kèm mức cọc và phí hoa hồng sàn")
    public ResponseEntity<ApiResponse<List<RoomTypeDepositFeeResponseDTO>>> getRoomTypeDepositFees() {
        List<RoomTypeDepositFeeResponseDTO> result = adminService.getRoomTypeDepositFees();
        return ResponseEntity.ok(ApiResponse.ok(result, "Lấy danh sách biểu phí cọc & sàn thành công"));
    }

    // ==========================================
    // QUẢN LÝ & KIỂM SOÁT BÀI ĐĂNG Ở GHÉP
    // ==========================================

    @GetMapping("/roommates")
    @Operation(summary = "Admin lấy danh sách bài đăng ở ghép")
    public ResponseEntity<ApiResponse<List<RoommateDtos.AdminPost>>> getRoommatePosts(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword) {
        return ResponseEntity.ok(ApiResponse.ok(
                roommateService.adminList(status, keyword),
                "Lấy danh sách bài đăng ở ghép thành công"
        ));
    }

    @GetMapping("/roommates/{id}")
    @Operation(summary = "Admin xem chi tiết bài đăng ở ghép kèm bình luận và đơn đăng ký")
    public ResponseEntity<ApiResponse<RoommateDtos.AdminPostDetail>> getRoommatePostDetail(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(
                roommateService.adminDetail(id),
                "Lấy chi tiết bài đăng ở ghép thành công"
        ));
    }

    @PatchMapping("/roommates/{id}/hide")
    @Operation(summary = "Admin ẩn bài đăng ở ghép vi phạm")
    public ResponseEntity<ApiResponse<Void>> hideRoommatePost(
            @PathVariable String id,
            @Valid @RequestBody RoommateDtos.AdminActionInput input) {
        roommateService.adminHide(id, input.lyDo());
        return ResponseEntity.ok(ApiResponse.ok(null, "Đã ẩn bài đăng ở ghép vi phạm"));
    }

    @PatchMapping("/roommates/{id}/restore")
    @Operation(summary = "Admin khôi phục bài đăng ở ghép")
    public ResponseEntity<ApiResponse<Void>> restoreRoommatePost(@PathVariable String id) {
        roommateService.adminRestore(id);
        return ResponseEntity.ok(ApiResponse.ok(null, "Đã khôi phục bài đăng ở ghép"));
    }

    @DeleteMapping("/roommates/{id}")
    @Operation(summary = "Admin xóa vĩnh viễn bài đăng ở ghép vi phạm")
    public ResponseEntity<ApiResponse<Void>> deleteRoommatePost(@PathVariable String id) {
        roommateService.adminDelete(id);
        return ResponseEntity.ok(ApiResponse.ok(null, "Đã xóa bài đăng ở ghép"));
    }

    @DeleteMapping("/roommates/{id}/comments/{commentId}")
    @Operation(summary = "Admin xóa bình luận vi phạm dưới bài đăng ở ghép")
    public ResponseEntity<ApiResponse<Void>> deleteRoommateComment(
            @PathVariable String id,
            @PathVariable String commentId) {
        roommateService.adminDeleteComment(id, commentId);
        return ResponseEntity.ok(ApiResponse.ok(null, "Đã xóa bình luận vi phạm"));
    }

    @GetMapping("/room-types/deposit-fees/history")
    @Operation(summary = "Admin xem lịch sử kiểm toán thay đổi biểu phí cọc & hoa hồng sàn")
    public ResponseEntity<ApiResponse<List<DepositFeeHistoryResponseDTO>>> getDepositFeeHistory(
            @RequestParam(required = false) String maLpt) {
        List<DepositFeeHistoryResponseDTO> result = adminService.getDepositFeeHistory(maLpt);
        return ResponseEntity.ok(ApiResponse.ok(result, "Lấy lịch sử thay đổi biểu phí thành công"));
    }

    @GetMapping("/room-types/deposit-fees/history/paged")
    @Operation(summary = "Admin xem lịch sử kiểm toán biểu phí có phân trang (mới nhất trước)")
    public ResponseEntity<ApiResponse<Page<DepositFeeHistoryResponseDTO>>> getDepositFeeHistoryPaged(
            @RequestParam(required = false) String maLpt,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.getDepositFeeHistoryPaged(maLpt, page, size),
                "Lấy lịch sử thay đổi biểu phí phân trang thành công"
        ));
    }

    @PutMapping("/room-types/{maLpt}/deposit-fee")
    @Operation(summary = "Admin cập nhật mức tiền cọc và phí thu sàn cho một loại phòng")
    public ResponseEntity<ApiResponse<RoomTypeDepositFeeResponseDTO>> updateDepositFee(
            @PathVariable String maLpt,
            @Valid @RequestBody UpdateDepositFeeRequest request) {
        RoomTypeDepositFeeResponseDTO result = adminService.updateDepositFee(maLpt, request);
        return ResponseEntity.ok(ApiResponse.ok(result, "Cập nhật biểu phí cọc & sàn thành công"));
    }

    @PostMapping("/room-types")
    @Operation(summary = "Admin tạo mới loại phòng trọ (kèm mức cọc & hoa hồng sàn mặc định)")
    public ResponseEntity<ApiResponse<CategoryResponse>> createRoomType(
            @Valid @RequestBody RoomTypeCreateRequest request) {
        CategoryResponse result = adminService.createRoomType(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(result, "Tạo mới loại phòng thành công"));
    }

    @PutMapping("/room-types/{maLpt}")
    @Operation(summary = "Admin chỉnh sửa tên và mô tả loại phòng")
    public ResponseEntity<ApiResponse<CategoryResponse>> updateRoomType(
            @PathVariable String maLpt,
            @Valid @RequestBody CategoryUpdateRequest request) {
        CategoryResponse result = adminService.updateRoomType(maLpt, request);
        return ResponseEntity.ok(ApiResponse.ok(result, "Cập nhật loại phòng thành công"));
    }

    @DeleteMapping("/room-types/{maLpt}")
    @Operation(summary = "Admin xóa loại phòng trọ (chặn nếu đang có phòng sử dụng)")
    public ResponseEntity<ApiResponse<Void>> deleteRoomType(@PathVariable String maLpt) {
        adminService.deleteRoomType(maLpt);
        return ResponseEntity.ok(ApiResponse.ok(null, "Đã xóa loại phòng trọ thành công"));
    }

    @PostMapping("/amenities")
    @Operation(summary = "Admin tạo mới tiện ích phòng trọ")
    public ResponseEntity<ApiResponse<AmenityResponse>> createAmenity(
            @Valid @RequestBody CategoryUpdateRequest request) {
        AmenityResponse result = adminService.createAmenity(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(result, "Tạo mới tiện ích thành công"));
    }

    @PutMapping("/amenities/{maTienIch}")
    @Operation(summary = "Admin chỉnh sửa tên và mô tả tiện ích")
    public ResponseEntity<ApiResponse<AmenityResponse>> updateAmenity(
            @PathVariable String maTienIch,
            @Valid @RequestBody CategoryUpdateRequest request) {
        AmenityResponse result = adminService.updateAmenity(maTienIch, request);
        return ResponseEntity.ok(ApiResponse.ok(result, "Cập nhật tiện ích thành công"));
    }

    @DeleteMapping("/amenities/{maTienIch}")
    @Operation(summary = "Admin xóa tiện ích phòng trọ (chặn nếu đang có phòng sử dụng)")
    public ResponseEntity<ApiResponse<Void>> deleteAmenity(@PathVariable String maTienIch) {
        adminService.deleteAmenity(maTienIch);
        return ResponseEntity.ok(ApiResponse.ok(null, "Đã xóa tiện ích thành công"));
    }
}
