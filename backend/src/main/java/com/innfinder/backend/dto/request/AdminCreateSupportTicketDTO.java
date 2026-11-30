package com.innfinder.backend.dto.request;

import com.innfinder.backend.entity.enums.MucDoViPham;
import com.innfinder.backend.entity.enums.TrangThaiKhieuNai;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminCreateSupportTicketDTO {

    @NotBlank(message = "Vui lòng chọn khách hàng cần hỗ trợ")
    private String maNguoiGui;

    private String doiTuongKhieuNai;

    private String maDatLich;

    @NotBlank(message = "Vui lòng nhập nội dung cần hỗ trợ")
    @Size(min = 5, max = 2000, message = "Nội dung hỗ trợ phải từ 5 đến 2000 ký tự")
    private String vanDe;

    private TrangThaiKhieuNai trangThai;

    private MucDoViPham mucDoViPham;

    @Size(max = 2000, message = "Ghi chú xử lý không được vượt quá 2000 ký tự")
    private String ketQua;

    private boolean hoanCoc;
}
