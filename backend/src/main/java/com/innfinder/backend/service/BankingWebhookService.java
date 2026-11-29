package com.innfinder.backend.service;

import com.innfinder.backend.dto.webhook.CassoTransactionItem;
import com.innfinder.backend.dto.webhook.CassoWebhookPayload;
import com.innfinder.backend.dto.webhook.SePayWebhookPayload;
import com.innfinder.backend.entity.GiaoDich;
import com.innfinder.backend.entity.PhieuDatLich;
import com.innfinder.backend.entity.enums.TrangThaiDatLich;
import com.innfinder.backend.entity.enums.TrangThaiGD;
import com.innfinder.backend.exception.AppException;
import com.innfinder.backend.exception.ErrorCode;
import com.innfinder.backend.repository.GiaoDichRepository;
import com.innfinder.backend.repository.PhieuDatLichRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Service xử lý đối soát Webhook biến động số dư tài khoản ngân hàng từ SePay
 * Hỗ trợ cả 2 chiều:
 * 1. Tiền vào (in): Khách hàng nộp cọc giữ chân lịch xem phòng.
 * 2. Tiền ra (out): Admin/Sàn chuyển khoản hoàn cọc hoặc chi trả tiền rút về ngân hàng.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BankingWebhookService {

    private final PhieuDatLichRepository phieuDatLichRepository;
    private final GiaoDichRepository giaoDichRepository;
    private final TransactionService transactionService;

    @Autowired(required = false)
    private CacheManager cacheManager;

    @Value("${sepay.enabled:false}")
    private boolean sepayEnabled = true;

    @Value("${sepay.api-key:sepay_innfinder_secret_key_2026}")
    private String sepayApiKey;

    @Value("${casso.enabled:true}")
    private boolean cassoEnabled = true;

    @Value("${casso.secure-token:}")
    private String cassoSecureToken;

    // Pattern 1: Bắt buộc tiền tố IFCOC hoặc DL theo sau là đúng 12 số (Ví dụ: IFCOC202611290001 hoặc DL202611290001)
    private static final Pattern PATTERN_PREFIX = Pattern.compile("(?i)(?<![A-Z0-9])(?:IFCOC|DL)\\s*(\\d{12})(?!\\d)");

    // Pattern nhận diện mã giao dịch tiền ra: Bắt buộc tiền tố GD + đúng 12 số (Ví dụ: GD202611290001)
    private static final Pattern PATTERN_GD_PREFIX = Pattern.compile("(?i)(?<![A-Z0-9])GD\\s*(\\d{12})(?!\\d)");

    /**
     * Xử lý webhook từ SePay khi có biến động số dư tài khoản
     */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, Object> xuLySePayWebhook(String authHeader, SePayWebhookPayload payload) {
        log.info("[SePay Webhook] Nhận request: referenceCode={}, transferType={}, amount={}, content={}",
                payload.getReferenceCode(), payload.getTransferType(), payload.getTransferAmount(), payload.getContent());

        // Kiểm tra cờ bật/tắt của cổng SePay
        if (!sepayEnabled) {
            log.warn("[SePay Webhook] Cổng SePay hiện đang bị tắt (sepay.enabled=false). Bỏ qua request.");
            return Map.of("success", false, "message", "Cổng webhook SePay hiện đang bị vô hiệu hóa (disabled)");
        }

        // 1. Kiểm tra API Key bắt buộc từ header Authorization
        if (sepayApiKey == null || sepayApiKey.isBlank() || authHeader == null || authHeader.isBlank()) {
            log.warn("[SePay Webhook] Thiếu cấu hình API Key hoặc header Authorization.");
            return Map.of("success", false, "message", "Thiếu thông tin xác thực Authorization");
        }
        String trimmedKey = sepayApiKey.trim();
        String trimmedHeader = authHeader.trim();
        String expected = "Apikey " + trimmedKey;
        if (!trimmedHeader.equalsIgnoreCase(expected) && !trimmedHeader.equals(trimmedKey)) {
            log.warn("[SePay Webhook] Header Authorization không hợp lệ.");
            return Map.of("success", false, "message", "Authorization không hợp lệ");
        }
    
        String rawContent = payload.getContent() != null ? payload.getContent() : payload.getDescription();
        if (rawContent == null || rawContent.isBlank()) {
            log.warn("[SePay Webhook] Không có nội dung chuyển khoản để đối soát.");
            return Map.of("success", false, "message", "Nội dung chuyển khoản trống");
        }

        String transferType = payload.getTransferType() != null ? payload.getTransferType().trim().toLowerCase() : "in";

        // =========================================================================
        // NHÁNH 1: TIỀN RA (transferType == "out") - Tự động đối soát Hoàn cọc & Rút tiền
        // =========================================================================
        if ("out".equalsIgnoreCase(transferType)) {
            return xuLySePayTienRa(payload, rawContent);
        }

        // =========================================================================
        // NHÁNH 2: TIỀN VÀO (transferType == "in") - Tự động đối soát Nộp cọc xem phòng
        // =========================================================================
        return xuLySePayTienVao(payload, rawContent);
    }

    /**
     * Xử lý giao dịch tiền ra khỏi tài khoản Sàn (Admin chuyển khoản hoàn cọc hoặc duyệt rút tiền)
     */
    private Map<String, Object> xuLySePayTienRa(SePayWebhookPayload payload, String rawContent) {
        String maGiaoDich = extractMaGiaoDich(rawContent);
        if (maGiaoDich == null) {
            log.info("[SePay Webhook] Bỏ qua giao dịch tiền ra không tìm thấy mã GD: '{}'", rawContent);
            return Map.of("success", true, "message", "Bỏ qua giao dịch tiền ra không có mã GD");
        }

        GiaoDich gd = giaoDichRepository.findById(maGiaoDich).orElse(null);
        if (gd == null) {
            log.warn("[SePay Webhook] Mã giao dịch tiền ra không tồn tại trong CSDL: {}", maGiaoDich);
            return Map.of("success", false, "message", "Giao dịch không tồn tại: " + maGiaoDich);
        }

        if (gd.getTrangThai() == TrangThaiGD.THANH_CONG || gd.getTrangThai() == TrangThaiGD.HOAN_TIEN) {
            log.info("[SePay Webhook] Giao dịch {} đã được đối soát hoàn tất trước đó.", maGiaoDich);
            return Map.of("success", true, "message", "Giao dịch đã hoàn tất trước đó");
        }

        if (gd.getTrangThai() != TrangThaiGD.CHO_THANH_TOAN) {
            log.warn("[SePay Webhook] Giao dịch {} có trạng thái {} (không phải CHO_THANH_TOAN). Bỏ qua.", maGiaoDich, gd.getTrangThai());
            return Map.of("success", false, "message", "Giao dịch không ở trạng thái chờ thanh toán");
        }

        if (!"HOAN_COC".equals(gd.getLoaiGiaoDich()) && !"RUT_TIEN".equals(gd.getLoaiGiaoDich())) {
            log.warn("[SePay Webhook] Giao dịch {} có loại {} không thuộc nhóm chi tiền ra. Bỏ qua.", maGiaoDich, gd.getLoaiGiaoDich());
            return Map.of("success", false, "message", "Loại giao dịch không hỗ trợ đối soát tiền ra");
        }

        Long transferAmount = payload.getTransferAmount();
        if (transferAmount == null || gd.getSoTien() == null || !transferAmount.equals(gd.getSoTien())) {
            log.warn("[SePay Webhook] Số tiền chi ({}) không khớp giao dịch {} ({}). Bỏ qua.",
                    transferAmount, maGiaoDich, gd.getSoTien());
            return Map.of("success", false, "message", "Số tiền chi không khớp với giao dịch");
        }

        String refCode = payload.getReferenceCode() != null && !payload.getReferenceCode().isBlank()
                ? payload.getReferenceCode().trim()
                : (payload.getId() != null ? String.valueOf(payload.getId()) : null);
        if (refCode != null && giaoDichRepository.existsByMaThamChieuNganHang(refCode)) {
            log.info("[SePay Webhook] Mã tham chiếu {} đã được đối soát trước đó.", refCode);
            return Map.of("success", true, "message", "Mã tham chiếu ngân hàng đã được đối soát trước đó");
        }

        // Tự động chuyển trạng thái sang THANH_CONG
        gd.setTrangThai(TrangThaiGD.THANH_CONG);
        String timeNow = LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"));
        gd.setMaThamChieuNganHang(refCode);
        String oldNote = gd.getNoiDung() != null ? gd.getNoiDung() : "";
        gd.setNoiDung(oldNote + " [ĐÃ TỰ ĐỘNG ĐỐI SOÁT SEPAY TIỀN RA lúc " + timeNow + " - Mã SePay: " + refCode + "]");
        giaoDichRepository.save(gd);

        // Xóa cache thống kê Admin để cập nhật số liệu
        evictAdminStatisticsCache();

        log.info("[SePay Webhook] ĐỐI SOÁT THÀNH CÔNG TIỀN RA: Giao dịch {} đã hoàn tất chuyển tiền (GD: {})",
                maGiaoDich, refCode);

        return Map.of(
                "success", true,
                "maGiaoDich", maGiaoDich,
                "amount", payload.getTransferAmount() != null ? payload.getTransferAmount() : gd.getSoTien(),
                "message", "Đối soát tiền ra thành công"
        );
    }

    /**
     * Xử lý webhook từ Casso khi có biến động số dư tài khoản ngân hàng
     */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, Object> xuLyCassoWebhook(String secureTokenHeader, CassoWebhookPayload payload) {
        log.info("[Casso Webhook] Nhận request: secure-token={}, error={}, dataCount={}",
                secureTokenHeader != null ? "***" : "null",
                payload != null ? payload.getError() : "null",
                payload != null ? payload.getTransactions().size() : 0);

        // 1. Kiểm tra cờ bật/tắt của Casso
        if (!cassoEnabled) {
            log.warn("[Casso Webhook] Cổng Casso hiện đang bị tắt bởi cấu hình (casso.enabled=false). Bỏ qua request.");
            return Map.of("success", false, "message", "Cổng webhook Casso hiện đang bị vô hiệu hóa (disabled)");
        }

        // 2. Kiểm tra token bảo mật (secure-token)
        if (cassoSecureToken == null || cassoSecureToken.isBlank() || secureTokenHeader == null
                || !cassoSecureToken.trim().equals(secureTokenHeader.trim())) {
            log.warn("[Casso Webhook] Mã bảo mật secure-token không hợp lệ hoặc chưa cấu hình");
            return Map.of("success", false, "message", "Mã bảo mật secure-token không hợp lệ");
        }

        List<CassoTransactionItem> transactions = payload != null ? payload.getTransactions() : Collections.emptyList();
        if (transactions.isEmpty()) {
            log.info("[Casso Webhook] Không có giao dịch nào trong payload data.");
            return Map.of("success", true, "message", "Không có giao dịch nào cần xử lý");
        }

        int successCount = 0;
        int total = transactions.size();

        for (CassoTransactionItem item : transactions) {
            if (item == null) continue;
            Long amount = item.getAmount() != null ? item.getAmount() : 0L;
            String rawContent = item.getDescription();

            // Tiền vào (Nộp cọc xem phòng)
            if (amount > 0) {
                String externalKey = item.getId() != null ? "CASSO_" + item.getId() : null;
                String rawId = item.getId() != null ? String.valueOf(item.getId()) : null;
                String refCode = item.getTid() != null ? item.getTid() : rawId;

                Map<String, Object> res = xuLyTienVao(
                        "Casso",
                        externalKey,
                        rawId,
                        amount,
                        rawContent,
                        refCode
                );

                if (Boolean.TRUE.equals(res.get("success")) && res.containsKey("maDatLich")) {
                    successCount++;
                }
            }
        }

        return Map.of(
                "success", true,
                "error", 0,
                "processed", successCount,
                "total", total,
                "message", "Đối soát Casso webhook hoàn tất (" + successCount + "/" + total + " thành công)"
        );
    }

    /**
     * Xử lý giao dịch tiền vào tài khoản Sàn (Khách hàng nộp cọc giữ chân lịch xem phòng)
     */
    private Map<String, Object> xuLySePayTienVao(SePayWebhookPayload payload, String rawContent) {
        String externalKey = payload.getId() != null ? "SEPAY_" + payload.getId() : null;
        String rawId = payload.getId() != null ? String.valueOf(payload.getId()) : null;
        String refCode = payload.getReferenceCode() != null ? payload.getReferenceCode() : rawId;
        Long transferAmount = payload.getTransferAmount() != null && payload.getTransferAmount() > 0
                ? payload.getTransferAmount()
                : 0L;
        return xuLyTienVao("SePay", externalKey, rawId, transferAmount, rawContent, refCode);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void xuLyCocThuNghiem(String maDatLich, String username) {
        PhieuDatLich phieu = phieuDatLichRepository.findByIdForUpdate(maDatLich)
                .orElseThrow(() -> new AppException(ErrorCode.APPOINTMENT_NOT_FOUND));
        if (username == null || phieu.getKhachHang() == null
                || !username.equals(phieu.getKhachHang().getTenDangNhap())) {
            throw new AppException(ErrorCode.ACCESS_DENIED);
        }
        if (phieu.getCoc() == null || phieu.getCoc() <= 0) {
            throw new AppException(ErrorCode.INVALID_APPOINTMENT_STATUS);
        }

        String maPhieu = phieu.getMaDatLich();
        if (giaoDichRepository.existsDepositByMaDatLich(phieu.getKhachHang().getMaNguoiDung(), maPhieu)) {
            return;
        }

        String testRef = "TEST_" + maPhieu;
        Map<String, Object> result = ghiNhanTienVao("thử nghiệm", null, phieu.getCoc(), testRef, phieu);
        if (!result.containsKey("amount")) {
            throw new AppException(ErrorCode.INVALID_APPOINTMENT_STATUS);
        }
    }

    /**
     * Hàm đối soát tiền vào cốt lõi dùng chung cho cả SePay và Casso
     */
    private Map<String, Object> xuLyTienVao(
            String providerName,
            String externalKey,
            String rawId,
            Long transferAmount,
            String rawContent,
            String refCode) {

        // 1. Kiểm tra chống xử lý lặp lại giao dịch (Idempotency ở cấp DB)
        if (isDuplicateExternalTransaction(externalKey, rawId, refCode)) {
            log.info("[{} Webhook] Giao dịch {} (Ref: {}) đã được xử lý trước đó. Bỏ qua ghi nhận trùng.",
                    providerName, externalKey != null ? externalKey : rawId, refCode);
            return Map.of("success", true, "message", "Giao dịch " + providerName + " đã được đối soát trước đó");
        }

        String maDatLich = extractMaDatLich(rawContent);
        if (maDatLich == null) {
            log.warn("[{} Webhook] Không tìm thấy mã lịch hẹn trong nội dung: '{}'", providerName, rawContent);
            return Map.of("success", true, "message", "Không tìm thấy mã lịch hẹn, không thể đối soát");
        }

        // Khóa phiếu với Pessimistic Lock để tuần tự hóa với các luồng hủy/xác nhận
        PhieuDatLich phieu = phieuDatLichRepository.findByIdForUpdate(maDatLich).orElse(null);
        if (phieu == null) {
            log.warn("[{} Webhook] Lịch hẹn không tồn tại trong CSDL: {}. Bỏ qua.", providerName, maDatLich);
            return Map.of("success", false, "message", "Lịch hẹn không tồn tại: " + maDatLich);
        }

        return ghiNhanTienVao(providerName, rawId, transferAmount, refCode, phieu);
    }

    private boolean isDuplicateExternalTransaction(String externalKey, String rawId, String refCode) {
        if (externalKey != null && giaoDichRepository.existsById(externalKey)) {
            return true;
        }
        if (rawId != null && !rawId.isBlank() && giaoDichRepository.existsByNoiDungContaining("ID: " + rawId + ",")) {
            return true;
        }
        return refCode != null && !refCode.isBlank() && giaoDichRepository.existsByMaThamChieuNganHang(refCode);
    }

    // Cả webhook và thao tác local đều giữ khóa trên phiếu trước khi ghi nhận.
    private Map<String, Object> ghiNhanTienVao(String providerName, String rawId,
            Long transferAmount, String refCode, PhieuDatLich phieu) {
        String maDatLich = phieu.getMaDatLich();
        // Chỉ tiếp nhận cọc khi phiếu ở trạng thái CHO_XAC_NHAN
        if (phieu.getTrangThai() != TrangThaiDatLich.CHO_XAC_NHAN) {
            log.warn("[{} Webhook] Phiếu {} ở trạng thái {} (không phải CHO_XAC_NHAN). Bỏ qua, không xử lý.",
                    providerName, maDatLich, phieu.getTrangThai());
            return Map.of("success", true, "message", "Phiếu không ở trạng thái chờ xác nhận, bỏ qua");
        }

        // Tính hạn chốt duyệt thực tế: min(thoiGianDat + 24h, ngayHen - 2h)
        LocalDateTime thoiGianDat = phieu.getThoiGianDat() != null ? phieu.getThoiGianDat() : phieu.getNgayHen().minusHours(24);
        LocalDateTime limit24h = thoiGianDat.plusHours(24);
        LocalDateTime limitHen = phieu.getNgayHen().minusHours(2);
        LocalDateTime hanDuyet = limit24h.isBefore(limitHen) ? limit24h : limitHen;
        LocalDateTime hanNopCoc = thoiGianDat.plusMinutes(AppointmentService.PAYMENT_TIMEOUT_MINUTES);
        LocalDateTime now = LocalDateTime.now();

        boolean quaHan15Phut = phieu.getCoc() != null && phieu.getCoc() > 0 && !now.isBefore(hanNopCoc);
        boolean quaHan = !now.isBefore(hanDuyet);
        if (quaHan || quaHan15Phut) {
            log.warn("[{} Webhook] Phiếu {} đã quá hạn nộp cọc ({}). Bỏ qua, không ghi nhận.",
                    providerName, maDatLich, quaHan15Phut ? "quá 15 phút" : "quá hạn duyệt");
            return Map.of("success", true, "message", quaHan15Phut
                    ? "Phiếu đã quá hạn 15 phút nộp cọc, bỏ qua"
                    : "Phiếu đã quá hạn nộp cọc, bỏ qua");
        }

        // Kiểm tra xem lịch hẹn đã có cọc hợp lệ trước đó chưa
        boolean daCoCocHopLe = phieu.getKhachHang() != null &&
                giaoDichRepository.existsDepositByMaDatLich(phieu.getKhachHang().getMaNguoiDung(), maDatLich);
        if (daCoCocHopLe) {
            log.info("[{} Webhook] Lịch hẹn {} đã có cọc hợp lệ trước đó. Bỏ qua không ghi nhận thêm.", providerName, maDatLich);
            return Map.of("success", true, "message", "Lịch hẹn đã có cọc hợp lệ trước đó");
        }

        Long amount = transferAmount != null && transferAmount > 0 ? transferAmount : 0L;
        Long tienCocYeuCau = phieu.getCoc() != null ? phieu.getCoc() : 0L;

        // QUY TẮC: Phải chuyển ĐÚNG CHÍNH XÁC số tiền cọc. Chuyển thiếu hoặc thừa -> Không ghi nhận
        if (!amount.equals(tienCocYeuCau)) {
            log.warn("[{} Webhook] Chuyển sai số tiền cọc lịch {}: Nhận {} đ, cần chính xác {} đ. Hệ thống không ghi nhận cọc.",
                    providerName, maDatLich, amount, tienCocYeuCau);
            return Map.of("success", true, "message", "Số tiền chuyển không khớp chính xác tiền cọc, hệ thống không ghi nhận");
        }

        // Chuyển đúng và đủ tiền -> Ghi nhận cọc hợp lệ để chủ trọ duyệt
        String maGiaoDich = transactionService.generateMaGiaoDich();
        String displayRef = refCode != null ? refCode : (rawId != null ? rawId : "");
        GiaoDich gdVao = GiaoDich.builder()
                .maGiaoDich(maGiaoDich)
                .phieuDatLich(phieu)
                .cocGoc(phieu.getCoc())
                .maThamChieuNganHang(displayRef.isBlank() ? null : displayRef)
                .nguoiDung(phieu.getKhachHang())
                .soTien(amount)
                .loaiGiaoDich("COC_XEM_PHONG")
                .noiDung("Tự động đối soát " + providerName + " cọc xem phòng " + phieu.getPhongTro().getMaPhongTro() +
                        " (Mã lịch: " + maDatLich + ", ID: " + (rawId != null ? rawId : "") + ", Ref: " + displayRef + ")")
                .ngayGiaoDich(LocalDateTime.now())
                .trangThai(TrangThaiGD.THANH_CONG)
                .build();
        giaoDichRepository.save(gdVao);

        evictAdminStatisticsCache();

        log.info("[{} Webhook] ĐỐI SOÁT THÀNH CÔNG: Đã ghi nhận cọc {} đ cho lịch {}", providerName, amount, maDatLich);
        return Map.of(
                "success", true,
                "maDatLich", maDatLich,
                "amount", amount,
                "message", "Nộp cọc giữ chân thành công qua " + providerName
        );
    }

    private void evictAdminStatisticsCache() {
        try {
            if (cacheManager != null) {
                if (cacheManager.getCache("admin_statistics") != null) {
                    cacheManager.getCache("admin_statistics").clear();
                }
                if (cacheManager.getCache("admin_status_counts") != null) {
                    cacheManager.getCache("admin_status_counts").clear();
                }
            }
        } catch (Exception ignored) {}
    }

    /**
     * Bóc tách mã lịch hẹn theo định dạng DLyyyyMMddxxxx (12 số) từ nội dung có tiền tố IFCOC hoặc DL
     */
    public String extractMaDatLich(String content) {
        if (content == null) return null;

        Matcher m1 = PATTERN_PREFIX.matcher(content);
        if (m1.find()) {
            return "DL" + m1.group(1);
        }

        return null;
    }

    /**
     * Bóc tách mã giao dịch theo định dạng GDyyyyMMddxxxx (12 số) từ nội dung có tiền tố GD
     */
    public String extractMaGiaoDich(String content) {
        if (content == null) return null;

        Matcher m1 = PATTERN_GD_PREFIX.matcher(content);
        if (m1.find()) {
            return "GD" + m1.group(1);
        }

        return null;
    }
}
