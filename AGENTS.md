# INNFINDER - HỆ THỐNG QUY TẮC, ĐẶC TẢ NGHIỆP VỤ & CLASS DIAGRAM CHUẨN
### TÀI LIỆU DÀNH CHO TẤT CẢ AI AGENT & THÀNH VIÊN NHÓM PHÁT TRIỂN

> **QUY TẮC BẤT KHẢ XÂM PHẠM DÀNH CHO AI AGENT (ANTIGRAVITY / COPILOT / CURSOR):**
> 1. Mọi Agent khi vào dự án **BẮT BUỘC ĐỌC VÀ TUÂN THỦ** toàn bộ quy tắc, đặc tả class và ràng buộc regex trong file này.
> 2. **TUYỆT ĐỐI KHÔNG TỰ Ý SỬA CODE, TẠO MỚI HOẶC GHI ĐÈ FILE** khi chưa trình bày phương án và chưa được Tech Lead (User) duyệt bằng văn bản.
> 3. Áp dụng chuẩn **Sơ đồ Class Diagram mới**: Không tạo bảng `KhachHang`, không tạo mã riêng `maCT` cho `ChuTro`, không tạo bảng `Admin` riêng.

---

## MỤC LỤC
1. [Kiến trúc Kỹ thuật & Hạ tầng](#1-kiến-trúc-kỹ-thuật--hạ-tầng)
   - 1.1. Cơ sở Dữ liệu & Backend API
   - 1.2. Nền tảng Web Frontend (React 19, HeroUI v3, Tailwind v4, Vite 8)
   - 1.3. Nền tảng Mobile App (React Native 0.88, Expo SDK 58, HeroUI Native)
2. [Chi tiết Toàn bộ Luồng Nghiệp vụ Hệ thống (8 Use Cases Chính Thức)](#2-chi-tiết-toàn-bộ-luồng-nghiệp-vụ-hệ-thống-8-use-cases-chính-thức)
   - 2.1. Đăng ký & Nâng cấp vai trò Chủ trọ (UC: Đăng ký)
   - 2.2. Tìm kiếm & Xem chi tiết phòng trọ (UC: Tìm kiếm phòng trọ)
   - 2.3. Đặt lịch xem phòng, Cọc giữ chân, Hoàn cọc & Thu phí hoa hồng (Quy trình Swimlane cốt lõi)
   - 2.4. Đăng tin phòng trọ mới & Admin kiểm duyệt (UC: Thêm phòng trọ)
   - 2.5. Đánh giá chất lượng phòng sau khi xem (UC: Đánh giá phòng)
   - 2.6. Quản lý ví & Yêu cầu rút tiền về ngân hàng (UC: Tạo yêu cầu rút tiền)
   - 2.7. Gửi khiếu nại, Tố cáo & Xử lý vi phạm (UC: Gửi khiếu nại)
   - 2.8. Quản trị viên cập nhật & Quản lý người dùng (UC: Cập nhật tài khoản)
3. [Đặc tả Chi tiết 16 Class Thực thể (Theo Class Diagram Mới)](#3-đặc-tả-chi-tiết-16-class-thực-thể-theo-class-diagram-mới)
4. [Đặc tả Chi tiết 7 Enum Hệ thống](#4-đặc-tả-chi-tiết-7-enum-hệ-thống)
5. [Quy chuẩn Kỹ thuật Bắt buộc (Technical Architecture Standards)](#5-quy-chuẩn-kỹ-thuật-bắt-buộc-technical-architecture-standards)
6. [Quy chuẩn Đồng nhất Web Frontend & Phân công Phát triển 4 Thành viên](#6-quy-chuẩn-đồng-nhất-web-frontend--phân-công-phát-triển-4-thành-viên)
   - 6.1. Cấu trúc Thư mục Chuẩn Hóa (`web/src/`)
   - 6.2. Ma trận Phân công Trách nhiệm & Biên giới File/Route 4 Thành viên (Zero Git Conflict)
   - 6.3. Quy tắc Biên dịch & Code Style Web Bắt buộc (Strict Rules)
   - 6.4. Chuẩn hóa Gọi API & Quản lý State Client/Server
   - 6.5. Quy trình Phối hợp Nhánh Git (Git Collaboration Protocol)
7. [Quy trình Thao tác của Agent (Agent Workflow Protocol)](#7-quy-trình-thao-tác-của-agent-agent-workflow-protocol)

---

## 1. KIẾN TRÚC KỸ THUẬT & HẠ TẦNG

### 1.1. Cơ sở Dữ liệu & Backend API
- **Database**: MariaDB 11.2 (Docker Compose, Port `3307`, Database: `innfinder_db`, phpMyAdmin: `8081`) hỗ trợ failover Cloud DB linh hoạt qua `INNFINDER_DB_MODE`.
- **Backend Stack**: Spring Boot 4.1.2, Java 21, Spring Security Stateless, JJWT (0.12.6), Flyway Migration, Cloudinary SDK (1.38.0), SpringDoc OpenAPI (2.8.5), AI Semantic Search (Gemini 768-dim Vector Embedding qua bảng phụ trợ `phong_tro_vector`).
- **Phân lớp chuẩn**:
  - `com.innfinder.backend.entity`: Chứa các Entity nghiệp vụ (16 Class thực thể chuẩn trên Class Diagram, trong đó `TienIchPhong` và `PhongYeuThich` ánh xạ qua `@ManyToMany @JoinTable`, kèm thực thể hạ tầng `PhongTroVector`) và 7 Enum hệ thống.
  - `com.innfinder.backend.dto`: Chứa Request/Response DTO; bắt buộc dùng Bean Validation (`@Pattern`, `@NotBlank`, `@Min`, `@Max`, `@Email`).
  - `com.innfinder.backend.repository`: Spring Data JPA interface.
  - `com.innfinder.backend.service`: Nghiệp vụ trung tâm, quản lý Transaction `@Transactional`.
  - `com.innfinder.backend.controller`: REST Controller, luôn trả về cấu trúc `ApiResponse<T>`.
  - `com.innfinder.backend.exception`: Ngoại lệ chuẩn `AppException` & `ErrorCode`, xử lý tập trung bởi `GlobalExceptionHandler`.

### 1.2. Nền tảng Web Frontend (Single Page Application - SPA)
- **Core Runtime & Build Tool**: React 19.3+, TypeScript 5.9 (`verbatimModuleSyntax: true`, `noUnusedLocals: true`, alias `@/*` ➔ `./src/*`), Vite 8.x.
- **UI & Component System**: HeroUI v3 (`@heroui/react`, `@heroui/styles`) trên nền Tailwind CSS v4. Áp dụng mô hình Compound Components (`Card.Header`, `Card.Title`, ...). Tuyệt đối **KHÔNG** dùng `<HeroUIProvider>`.
- **Định tuyến (Routing)**: `react-router-dom` v7 với kiến trúc Multi-Layout lồng ghép (`AuthLayout`, `CustomerLayout`, `AdminLayout`, `LandlordLayout`) và Route Guards (`ProtectedRoute`).
- **Bản đồ Tương tác**: `leaflet` v1.9 (`RoomMap`, `MapPicker`) định vị tọa độ `kinhDo`, `viDo` của phòng trọ.
- **Quản lý State Client**: `zustand` v5 kết hợp middleware `persist` (Local Storage) cho phiên đăng nhập `useAuthStore`, thông báo `useNotificationStore`, yêu thích `useFavoriteStore` và tiến trình đặt lịch `useBookingStore`.
- **Quản lý Server Cache**: `@tanstack/react-query` v5 (`useQuery`, `useMutation`) tối ưu revalidation, caching và đồng bộ dữ liệu server.
- **HTTP Client**: `axios` với interceptor tập trung tự động đính kèm `Bearer JWT` từ `useAuthStore` và bóc tách dữ liệu chuẩn `ApiResponse<T>`.
- **Form & Validation**: `react-hook-form` tích hợp `@hookform/resolvers/zod` và `zod` v4 schema, đồng bộ 100% regex với Backend.
- **Biểu đồ & Phân tích**: `recharts` v3 cho thống kê doanh thu hoa hồng sàn (`phiThu`), lưu lượng và phân bố nghiệp vụ.
- **Icon & Thông báo**: `lucide-react` và `sonner` (Modern Rich Toast).

### 1.3. Nền tảng Mobile App (Mobile Application)
- **Framework & Runtime**: React Native 0.88+, Expo SDK 58.
- **UI Kit**: HeroUI Native kết hợp Uniwind (Tailwind CSS v4 for Native).
- **Navigation**: Expo Router / React Navigation v7.
- **State & Storage**: Zustand + Expo SecureStore (cho bảo mật lưu trữ JWT Token).

---

## 2. CHI TIẾT TOÀN BỘ LUỒNG NGHIỆP VỤ HỆ THỐNG (8 USE CASES CHÍNH THỨC)

### 2.1. Đăng ký & Nâng cấp vai trò Chủ trọ (UC: Đăng ký)
- **Mục đích**: Cho phép Khách vãng lai tạo tài khoản mới trên hệ thống để tìm kiếm phòng hoặc nộp hồ sơ xác thực trở thành Chủ trọ.
- **Actor chính**: Khách vãng lai (Chưa đăng nhập), Quản trị viên (`QUAN_TRI`).
- **Tiền điều kiện**: Tên đăng nhập, Email và số điện thoại chưa từng đăng ký trên hệ thống.
- **Luồng sự kiện chính**:
  1. Người dùng nhập thông tin cơ bản: Tên đăng nhập, Họ và tên, Mật khẩu, Xác nhận mật khẩu, Email, Số điện thoại.
  2. Lựa chọn nhu cầu ban đầu: Người tìm thuê (`chuTro = false`) hoặc Đăng ký kèm hồ sơ Chủ trọ (Bước 2 Wizard: nhập số CCCD 12 số, tải ảnh 2 mặt CCCD, chọn ngân hàng và số tài khoản nhận tiền).
  3. Nhấn nút "Tạo tài khoản".
  4. Hệ thống kiểm tra dữ liệu: Regex email, sđt, cccd, số tài khoản, độ dài mật khẩu (`>= 8` ký tự) và mật khẩu xác nhận trùng khớp.
  5. Hệ thống tạo tài khoản `NguoiDung` (mã tự sinh `^ND\d{8}\d{4}$`, mặc định `vaiTro = KHACH_HANG`, `chuTro = false`).
  6. Nếu người dùng chọn đăng ký làm Chủ trọ (hoặc nâng cấp từ trang Hồ sơ cá nhân), hệ thống tạo bản ghi `YeuCauChuTro` (`trangThai = CHO_DUYET`). Khi Admin phê duyệt (`DA_DUYET`), hệ thống bật cờ `chuTro = true` và khởi tạo bản ghi `ChuTro` (`soDu = 0`, `diemUyTin = 100`).
- **Luồng thay thế / Ngoại lệ**:
  - *Lỗi mật khẩu không khớp*: Báo lỗi và yêu cầu nhập lại.
  - *Tên đăng nhập / Email / SĐT đã tồn tại*: Báo lỗi trùng lặp dữ liệu.

---

### 2.2. Tìm kiếm & Xem chi tiết phòng trọ (UC: Tìm kiếm phòng trọ)
- **Mục đích**: Giúp khách hàng tìm thấy phòng trọ phù hợp nhất theo nhu cầu vị trí, giá cả và tiện ích.
- **Actor chính**: Khách hàng / Khách vãng lai.
- **Tiền điều kiện**: Truy cập giao diện tìm kiếm phòng trọ.
- **Luồng sự kiện chính**:
  1. Khách hàng nhập tiêu chí tìm kiếm: Khu vực/địa chỉ, mức giá từ - đến, diện tích, số người ở, loại phòng (`LoaiPhongTro`), các tiện ích mong muốn (`TienIch`).
  2. Nhấn nút "Tìm kiếm".
  3. Hệ thống truy vấn các phòng có trạng thái `TrangThaiPhongTro = DA_DUYET`, hiển thị danh sách kết quả kết hợp đánh dấu (marker) trên bản đồ dựa trên `kinhDo`, `viDo`.
  4. Khách hàng chọn một phòng trọ để xem chi tiết.
  5. Hệ thống hiển thị trang thông tin chi tiết phòng: Ảnh thực tế (`HinhAnh`), giá thuê, tiền cọc hợp đồng (`cocPhong`), danh sách tiện ích (`TienIchPhong`), nội quy, vị trí trên bản đồ, điểm uy tín của Chủ trọ và các đánh giá (`DanhGia`) từ khách trước.
- **Luồng thay thế**:
  - Khách hàng có thể bấm nút "Yêu thích" để lưu phòng vào danh sách `PhongYeuThich`.

---

### 2.3. Đặt lịch xem phòng, Cọc giữ chân, Hoàn cọc & Thu phí hoa hồng (Quy trình Swimlane cốt lõi)
- **Mục đích**: Đảm bảo quyền lợi giữa Khách thuê và Chủ trọ, hạn chế tình trạng "bỏ bom" lịch hẹn thông qua cơ chế cọc giữ chân linh hoạt theo loại phòng.
- **Actor chính**: Khách hàng (`NguoiDung`), Chủ trọ (`ChuTro`), Hệ thống trung gian InnFinder.
- **Bản chất kinh tế & Ranh giới quản lý của Sàn**:
  - **SÀN CHỈ QUẢN LÝ HOA HỒNG (`phiThu`) VÀ CỌC GIỮ CHÂN LỊCH XEM (`coc`)**: Sàn InnFinder **TUYỆT ĐỐI KHÔNG QUẢN LÝ TIỀN CỌC HỢP ĐỒNG PHÒNG (`cocPhong`) HAY TIỀN GIÁ THUÊ PHÒNG (`giaThue`)**. Tiền thuê phòng và tiền cọc hợp đồng là thỏa thuận thanh toán trực tiếp giữa Khách thuê và Chủ trọ ngoài đời thực.
  - Mức cọc giữ chân xem phòng (`Coc.soTienCoc`) được quy định **động theo từng loại phòng** (`LoaiPhongTro`).
  - Phí dịch vụ hệ thống (`PhiThu.phi`) là khoản hoa hồng hệ thống trích lại từ tiền cọc giữ chân khi giao dịch thuê phòng thành công.
  - **QUY TẮC BẤT KHẢ XÂM PHẠM VỀ DOANH THU SÀN (PLATFORM REVENUE RULE)**:
    - Sàn InnFinder vận hành theo cơ chế thu phí hoa hồng môi giới thành công. Doanh thu của hệ thống **BẮT BUỘC ĐƯỢC TÍNH TỪ TỔNG `phiThu` CỦA CÁC PHIẾU ĐẶT LỊCH ĐÃ HOÀN TẤT** (`PhieuDatLich.trangThai = HOAN_THANH`).
    - **NGHIÊM CẤM TÍNH DOANH THU TỪ BẢNG `GiaoDich`**: Bảng `GiaoDich` chỉ đóng vai trò là sổ cái ghi nhận biến động dòng tiền (tiền cọc tạm giữ, hoàn cọc cho chủ trọ, thanh toán hoa hồng cho sàn, rút tiền). Việc tính tổng số tiền giao dịch làm sai lệch hoàn toàn bản chất tài chính của sàn.
  - **Cơ chế Thu phí Hoa hồng thông qua Thế chân cọc (Landlord Deposit Advance Workflow)**:
    1. **Đặt lịch & Nộp cọc cho Hệ thống**: Khách hàng xem phòng, gửi yêu cầu đặt lịch hẹn và nộp tiền cọc giữ chân (`coc`, ví dụ 200.000 VNĐ) cho Hệ thống. Hệ thống tạo `PhieuDatLich` (trạng thái `CHO_XAC_NHAN`) và tạm giữ khoản tiền cọc này.
    2. **Xác nhận lịch**: Chủ trọ nhận thông báo và bấm "Xác nhận lịch xem" (trạng thái đổi sang `XAC_NHAN`).
    3. **Dẫn xem & Hoàn cọc trực tiếp**: Đến giờ hẹn, Chủ trọ dẫn khách xem phòng thực tế. Tại buổi gặp, **Chủ trọ trực tiếp trả lại 100% tiền cọc (200.000 VNĐ) cho Khách hàng** (bằng tiền mặt hoặc chuyển khoản ngoài).
    4. **Xác nhận đã nhận cọc**: Khách hàng bấm xác nhận trên app (hoặc quét mã) là "Đã nhận lại cọc từ Chủ trọ". Khi đó, quyền sở hữu khoản cọc 200.000 VNĐ đang do Hệ thống InnFinder tạm giữ chính thức chuyển dịch sang cho Chủ trọ ("thế chân").
    5. **Hai bên xác nhận độc lập trên ứng dụng**:
       - Khách hàng bấm: `[Xác nhận thuê]` (`khachHangDongY = true`) HOẶC `[Xác nhận không thuê]` (`khachHangDongY = false`).
       - Chủ trọ bấm: `[Xác nhận thuê]` (`chuTroDongY = true`) HOẶC `[Xác nhận không thuê]` (`chuTroDongY = false`).
    6. **Xử lý tài chính và trạng thái theo ma trận quyết định**:
       - **Kịch bản 1: CẢ 2 BÊN CÙNG BẤM [XÁC NHẬN THUÊ]** (`khachHangDongY = true` VÀ `chuTroDongY = true`):
         - Hệ thống trích thu phí hoa hồng = `phiThu` (ví dụ: 20.000 VNĐ).
         - Chủ trọ nhận khoản tiền `(coc - phiThu)` từ Hệ thống vào ví (ví dụ: 200.000 - 20.000 = 180.000 VNĐ). *(Như vậy Chủ trọ thực tế đã chi trả đúng khoản phí hoa hồng 20.000 VNĐ cho sàn)*.
         - Khách hàng không bị trừ thêm phí nào từ sàn.
         - Cập nhật `PhieuDatLich` -> `HOAN_THANH`.
         - Cập nhật `PhongTro` -> `HOAN_THANH` (tự động ẩn khỏi tìm kiếm).
       - **Kịch bản 2: CÓ ÍT NHẤT 1 BÊN BẤM [KHÔNG THUÊ]** (Khách từ chối thuê HOẶC Chủ trọ từ chối cho thuê):
         - Hệ thống hoàn trả đủ 100% cọc `coc` (ví dụ 200.000 VNĐ) từ Hệ thống vào ví của Chủ trọ (để bù lại khoản 200k chủ trọ đã ứng trả trước cho khách).
         - Sàn thu phí hoa hồng = 0 VNĐ.
         - Cập nhật `PhieuDatLich` -> `HUY` (ghi nhận lý do hủy vào `liDoHuy`).
         - Giữ nguyên `PhongTro` -> `DA_DUYET` (vẫn hiển thị tìm kiếm để đón khách khác).

```mermaid
sequenceDiagram
    autonumber
    actor KH as Khách hàng (NguoiDung)
    participant HT as Hệ thống InnFinder
    actor CT as Chủ trọ (ChuTro)

    KH->>HT: Xem phòng trọ (Trạng thái: DA_DUYET)
    KH->>HT: Gửi yêu cầu đặt lịch xem & nộp cọc giữ chân cho Hệ thống (coc)
    HT-->>HT: Tạo PhieuDatLich (Trạng thái: CHO_XAC_NHAN), tạm giữ cọc
    HT->>CT: Gửi thông báo có lịch hẹn mới
    
    CT->>HT: Bấm "Xác nhận lịch xem" (Trạng thái đổi thành: XAC_NHAN)
    
    Note over KH,CT: Đến lịch hẹn - Gặp mặt dẫn xem thực tế
    CT->>KH: Dẫn khách xem phòng và trả cọc trực tiếp cho khách (tiền mặt / CK)
    KH->>HT: Bấm xác nhận "Đã nhận lại cọc từ Chủ trọ" (Quyền nhận cọc tại HT chuyển sang CT)
    
    Note over KH,CT: Hai bên độc lập đưa ra quyết định trên App
    KH->>HT: Chọn [Xác nhận thuê] HOẶC [Không thuê] (khachHangDongY)
    CT->>HT: Chọn [Xác nhận thuê] HOẶC [Không thuê] (chuTroDongY)
    
    alt Kịch bản 1: CẢ 2 BÊN CÙNG BẤM [XÁC NHẬN THUÊ] (khachHangDongY = true && chuTroDongY = true)
        HT->>HT: Thu phí hoa hồng sàn = phiThu (Ví dụ: 20.000 VNĐ)
        HT->>CT: Chuyển (coc - phiThu) từ Hệ thống vào ví Chủ trọ (Ví dụ: 180.000 VNĐ)
        HT-->>HT: Cập nhật PhieuDatLich -> HOAN_THANH
        HT-->>HT: Cập nhật PhongTro -> HOAN_THANH (Tự động ẩn khỏi tìm kiếm)
    else Kịch bản 2: CÓ BÊN BẤM [KHÔNG THUÊ] (Ít nhất 1 bên chọn false)
        HT->>CT: Hoàn trả đủ 100% cọc (coc) từ Hệ thống vào ví Chủ trọ (Ví dụ: 200.000 VNĐ)
        HT-->>HT: Sàn thu phí = 0 VNĐ
        HT-->>HT: Cập nhật PhieuDatLich -> HUY (Lưu lý do vào liDoHuy)
        HT-->>HT: Giữ nguyên PhongTro -> DA_DUYET (Vẫn hiển thị tìm kiếm)
    end
```

---

### 2.4. Đăng tin phòng trọ mới & Admin kiểm duyệt (UC: Thêm phòng trọ)
- **Mục đích**: Cho phép Chủ trọ tạo bài đăng cho thuê và Admin kiểm duyệt chất lượng trước khi hiển thị công khai.
- **Actor chính**: Chủ trọ (`ChuTro`), Quản trị viên (`Admin` - `NguoiDung` có `vaiTro = QUAN_TRI`).
- **Tiền điều kiện**: Tài khoản đã đăng nhập và đã kích hoạt vai trò Chủ trọ (`chuTro = true`).
- **Luồng sự kiện chính**:
  1. Chủ trọ chọn chức năng "Thêm phòng trọ".
  2. Điền đầy đủ thông tin: Tiêu đề, địa chỉ, tọa độ bản đồ (`kinhDo`, `viDo`), giá thuê (`giaThue`), diện tích (`dienTich`), số người tối đa, loại phòng (`LoaiPhongTro`), tiền cọc hợp đồng (`cocPhong`), chọn danh sách tiện ích (`TienIchPhong`) và upload tối thiểu 1 hình ảnh đại diện (`HinhAnh`).
  3. Bấm "Gửi duyệt bài".
  4. Hệ thống kiểm tra hợp lệ và sinh mã phòng tự động theo định dạng `PTddMMyyyyXXXX` (`^PT\d{12}$`, 14 ký tự).
  5. Hệ thống lưu phòng với trạng thái `TrangThaiPhongTro = CHO_DUYET`.
  6. Admin truy cập màn hình kiểm duyệt:
     - *Nếu duyệt*: Trạng thái chuyển thành `DA_DUYET` ➔ Phòng hiển thị công khai trên ứng dụng.
     - *Nếu từ chối*: Trạng thái chuyển thành `HUY` kèm lý do từ chối ➔ Gửi thông báo cho Chủ trọ.

---

### 2.5. Đánh giá chất lượng phòng sau khi xem (UC: Đánh giá phòng)
- **Mục đích**: Khách hàng chia sẻ trải nghiệm thực tế về phòng trọ và thái độ của chủ trọ.
- **Actor chính**: Khách hàng (`NguoiDung`).
- **Tiền điều kiện**: Khách hàng đã hoàn thành việc xem phòng (phiếu đặt lịch đã xác nhận xem phòng hoặc đạt trạng thái `HOAN_THANH`).
- **Luồng sự kiện chính**:
  1. Khách hàng truy cập vào phiếu hẹn trong lịch sử hoặc bấm thông báo "Đánh giá phòng đã xem".
  2. Chọn số sao đánh giá (từ 1 đến 5 sao theo trường `diem`).
  3. Viết nhận xét chi tiết vào trường `noiDung`.
  4. Đính kèm hình ảnh thực tế nếu có (dung lượng tối đa 10MB/ảnh).
  5. Bấm "Gửi đánh giá".
  6. Hệ thống lưu bản ghi vào `DanhGia`, cập nhật điểm trung bình của phòng và gửi thông báo cho Chủ trọ.

---

### 2.6. Quản lý ví & Yêu cầu rút tiền về ngân hàng (UC: Tạo yêu cầu rút tiền)
- **Mục đích**: Cho phép Chủ trọ / Người dùng rút số dư khả dụng từ ví hệ thống về tài khoản ngân hàng cá nhân đã liên kết.
- **Actor chính**: Chủ trọ (`ChuTro`), Người dùng (`NguoiDung`).
- **Tiền điều kiện**: Hồ sơ `ChuTro` có số dư khả dụng `soDu > 0` và `NguoiDung` đã liên kết tối thiểu 1 tài khoản ngân hàng (`TaiKhoanNganHang`).
- **Luồng sự kiện chính**:
  1. Người dùng chọn mục "Rút tiền" trên màn hình quản lý ví.
  2. Hệ thống hiển thị số dư khả dụng hiện tại (`ChuTro.soDu`) và danh sách tài khoản ngân hàng đã liên kết.
  3. Người dùng nhập số tiền muốn rút và chọn ngân hàng nhận tiền.
  4. Hệ thống kiểm tra ràng buộc: Số tiền rút phải `> 0`, nhỏ hơn hoặc bằng `soDu`, nằm trong hạn mức cho phép.
  5. Hệ thống hiển thị modal xác thực yêu cầu rút tiền.
  6. Người dùng xác nhận yêu cầu rút tiền.
  7. Hệ thống tạo bản ghi `GiaoDich` (`loaiGiaoDich = RUT_TIEN`) với trạng thái `TrangThaiGD = CHO_THANH_TOAN` và trừ/tạm giữ số dư tương ứng.
  8. Hệ thống thông báo tạo yêu cầu rút tiền thành công và chuyển cho bộ phận tài chính/Admin đối soát xử lý (`THANH_CONG` hoặc hoàn trả `THAT_BAI`/`HOAN_TIEN`).

---

### 2.7. Gửi khiếu nại, Tố cáo & Xử lý vi phạm (UC: Gửi khiếu nại)
- **Mục đích**: Giải quyết các tranh chấp, báo cáo thông tin phòng sai sự thật hoặc hành vi lừa đảo.
- **Actor chính**: Người gửi khiếu nại (`NguoiDung`), Quản trị viên (`QUAN_TRI`), Đối tượng bị phản ánh (`NguoiDung`).
- **Luồng sự kiện chính**:
  1. Người dùng chọn chức năng "Tạo khiếu nại".
  2. Điền thông tin: Chọn đối tượng khiếu nại, phòng liên quan (nếu có), mô tả chi tiết vấn đề (`vanDe`) và tải lên ảnh bằng chứng vi phạm (`hinhAnh`).
  3. Bấm "Gửi khiếu nại".
  4. Hệ thống tạo phiếu `PhieuKhieuNai` với trạng thái `TrangThaiKhieuNai = CHO_DUYET`.
  5. Admin tiếp nhận, đổi trạng thái sang `DANG_XU_LY`, liên hệ xác minh hai bên.
  6. Admin đưa ra kết luận xử lý:
     - Chuyển trạng thái sang `DA_XU_LI`.
     - Phân định mức độ vi phạm (`MucDoViPham`):
       - `NHE`: Ghi nhận cảnh cáo (`CANH_CAO_NHE`, `0` điểm); cộng dồn đủ mỗi `3` lần trong 30 ngày sẽ bị trừ `5` điểm uy tín (`CONG_DON_CANH_CAO_NHE`).
       - `TRUNG_BINH`: Trừ `10` điểm uy tín (`KHIEU_NAI_TRUNG_BINH`) của chủ trọ và tạm ẩn bài đăng `7` ngày (`tamAnDen`).
       - `NANG`: Đặt điểm uy tín về `0` (`KHIEU_NAI_NANG`), khóa tài khoản vĩnh viễn (`trangThaiKhoa = true`), chuyển các phòng `DA_DUYET`/`CHO_DUYET` sang `HUY`, hủy các lịch mở chưa `daNhanLaiCoc` và lập giao dịch `HOAN_COC` (`CHO_THANH_TOAN`) cho khách hàng.
     - Hỗ trợ hoàn cọc theo lịch hẹn chỉ định (`maDatLichHoanCoc`) trước khi chốt chế tài mức `NANG` để tránh hoàn trùng.

---

### 2.8. Quản trị viên cập nhật & Quản lý người dùng (UC: Cập nhật tài khoản)
- **Mục đích**: Cho phép Admin quản lý thông tin thành viên, hỗ trợ điều chỉnh tài khoản hoặc xử lý các sự cố nghiệp vụ.
- **Actor chính**: Quản trị viên (`QUAN_TRI`).
- **Tiền điều kiện**: Đăng nhập tài khoản có quyền Quản trị.
- **Luồng sự kiện chính**:
  1. Admin vào trang "Quản lý Người dùng".
  2. Tìm kiếm và chọn tài khoản cần quản lý theo mã định danh `maNguoiDung` hoặc Email/SĐT.
  3. Xem chi tiết thông tin: Hồ sơ cá nhân, vai trò, số dư, danh sách phòng trọ, lịch sử giao dịch và lịch sử vi phạm.
  4. Thực hiện chỉnh sửa trạng thái (Khóa tài khoản, Mở khóa, Cập nhật trạng thái duyệt CCCD trở thành Chủ trọ).
  5. Hệ thống ghi nhận lịch sử thay đổi (Audit Log) và thông báo đến người dùng.

---

### 2.9. Quy chuẩn Phạt, Điểm uy tín & Phục hồi Chủ trọ (`ReputationService`)
- **Nguyên tắc chung**: Mọi biến động điểm uy tín (`0..100`, khởi tạo `100`) của `ChuTro` đều phải ghi vết vào bảng `lich_su_diem_uy_tin` (`LichSuDiemUyTin`).
- **Các mức trừ điểm & chế tài tự động**:
  - `QUA_HAN_PHAN_HOI` (`-3` điểm): Chủ trọ quá hạn phản hồi lịch hẹn.
  - `HUY_LICH_SAU_XAC_NHAN` (`-5` điểm): Chủ trọ hủy lịch hẹn sau khi đã xác nhận (`XAC_NHAN`).
  - `NO_SHOW_CHU_TRO` (`-10` điểm): Chủ trọ vắng mặt (khách báo sau giờ hẹn `30` phút và chưa `daNhanLaiCoc`). Nếu tái phạm `> 2` lần trong 30 ngày ➔ tự động tạm ẩn bài đăng `7` ngày (`tamAnDen`, `TAM_AN_7_NGAY`), đồng thời hoàn cọc 100% cho khách (`CHO_THANH_TOAN`).
  - Khiếu nại (`NHE`, `TRUNG_BINH`, `NANG`): Theo quy tắc tại Mục 2.7.
- **Ngưỡng phân hạng & giới hạn đăng tin (`diemUyTin`)**:
  - `90..100`: *Chủ trọ Uy tín Cao*.
  - `81..89`: *Chủ trọ Tiêu chuẩn (Tốt)*.
  - `70..80`: *Chủ trọ Tiêu chuẩn (Mất đề xuất)*.
  - `50..69`: *Hạn chế* — Tối đa `3` phòng ở trạng thái `DA_DUYET` hoặc `CHO_DUYET`.
  - `30..49` (hoặc đang `isDangTamAn()`): *Đình chỉ đăng tin mới / mở lại phòng*. Khi điểm tụt từ `>= 50` xuống `< 50`, tự động kích hoạt tạm ẩn `7` ngày (`tamAnDen`).
  - `< 30`: *Tự động khóa tài khoản* (`TU_DONG_KHOA_UY_TIN_THAP`) và xử lý thu hồi phòng + hoàn cọc tương tự mức `NANG`.
- **Cơ chế phục hồi điểm uy tín**:
  - Hoàn thành giao dịch thuê (`PHUC_HOI_HOAN_THANH_THUE`): `+3` điểm.
  - Đánh giá mới (`PHUC_HOI_DANH_GIA`): 5 sao `+2` điểm, 4 sao `+1` điểm (tối đa `+10` điểm trong 30 ngày).
  - Chuỗi hoạt động sạch 30 ngày (`PHUC_HOI_CHUOI_SACH`, cron `0 0 2 * * *`): `+5` điểm nếu 30 ngày không vi phạm và có lịch hẹn hợp lệ (`XAC_NHAN` / `HOAN_THANH`).
  - Admin mở khóa (`ADMIN_MO_KHOA_PHUC_HOI`): khôi phục tối thiểu `50` điểm và gỡ `tamAnDen`; Admin điều chỉnh thủ công (`ADMIN_DIEU_CHINH`).

---

## 3. ĐẶC TẢ CHI TIẾT 16 CLASS THỰC THỂ (THEO CLASS DIAGRAM MỚI)

### 1. `NguoiDung` (Bảng trung tâm tài khoản hệ thống)
*Không còn bảng KhachHang và Admin riêng. Mọi đối tượng tài khoản (Khách hàng, Chủ trọ, Quản trị viên) đều xuất phát từ `NguoiDung`.*

| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `maNguoiDung` | String | `^ND\d{8}\d{4}$` | Định dạng: `ND` + `ddMMyyyy` + `XXXX` (14 ký tự) |
| 2 | `tenDangNhap` | String | Không rỗng, 3 đến 50 ký tự | Tên đăng nhập duy nhất |
| 3 | `hoVaTen` | String | Tối đa 100 ký tự | Họ và tên đầy đủ của người dùng |
| 4 | `matKhau` | String | Không rỗng, tối thiểu 8 ký tự | Lưu BCrypt hash |
| 5 | `hinhDaiDien` | String | Có thể rỗng, URL Cloudinary | Ảnh đại diện (Trên sơ đồ ghi HinhAnh) |
| 6 | `email` | String | `^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$` | Email chuẩn RFC 5322 |
| 7 | `sdt` | String | `^(03\|05\|07\|08\|09)\d{8}$` hoặc `^\+84\d{9}$` | Số điện thoại Việt Nam |
| 8 | `vaiTro` | VaiTro (Enum) | `QUAN_TRI`, `KHACH_HANG` | Phân quyền hệ thống |
| 9 | `cccd` | String | `^\d{12}$` | CCCD gồm đúng 12 chữ số |
| 10| `thoiGianMoTaiKhoan`| LocalDate | Không được rỗng, mặc định `LocalDate.now()` | Ngày tạo tài khoản |
| 11| `dsTaiKhoanNganHang`| List\<TaiKhoanNganHang\> | Quan hệ 1 - Nhiều (0..*) | Danh sách tài khoản ngân hàng liên kết |
| 12| `dsKhieuNai` | List\<PhieuKhieuNai\> | Có thể rỗng | Khiếu nại liên quan (Mức độ vi phạm lưu tại `PhieuKhieuNai.mucDoViPham`) |
| 13| `dsDanhGia` | List\<DanhGia\> | Có thể rỗng | Đánh giá đã thực hiện |
| 14| `dsGD` | List\<GiaoDich\> | Có thể rỗng | Lịch sử giao dịch |
| 15| `chuTro` | Boolean | True / False | Cờ xác định tài khoản đã kích hoạt vai trò Chủ trọ |
| 16| `trangThaiKhoa` | Boolean | True / False, mặc định `false` | Cờ khóa tài khoản khi vi phạm nghiêm trọng |

- **Phương thức bắt buộc**:
  - `+ NguoiDung(...)`
  - `+ isChuTro(): Boolean`
  - `+ toString(): String`

---

### 2. `ChuTro` (Mở rộng cho Người dùng là Chủ sở hữu phòng)
*Không còn mã `maCT` riêng. Định danh chủ trọ chính là `NguoiDung` thông qua liên kết `@MapsId` (1) --- (0..1).*

| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `diemUyTin` | int | `0..100`, mặc định khởi tạo là `100` | Điểm uy tín của chủ trọ |
| 2 | `soDu` | long | `>= 0` | Số dư tài khoản ví chủ trọ |
| 3 | `tamAnDen` | LocalDateTime | Có thể null | Mốc thời gian kết thúc tạm ẩn bài đăng do chế tài uy tín |
| 4 | `dsPhongTro` | List\<PhongTro\> | Quan hệ 1 - Nhiều | Danh sách phòng trọ đang quản lý |

- **Phương thức bắt buộc**:
  - `+ chuTro(diemUyTin, soDu)`
  - `+ isDangTamAn(): boolean` (`@Transient`, kiểm tra `tamAnDen != null && tamAnDen.isAfter(now)`)
  - `+ toString(): String`

---

### 3. `TaiKhoanNganHang`
| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `id` | Long | Khóa chính tự tăng | Định danh tài khoản ngân hàng |
| 2 | `soTaiKhoan` | String | `^\d{6,20}$` | Dãy từ 6 đến 20 chữ số |
| 3 | `tenNganHang` | String | Không rỗng, chỉ chứa chữ cái và khoảng trắng | Tên ngân hàng (ví dụ: `Vietcombank`) |
| 4 | `tenChuTaiKhoan` | String | Tối đa 100 ký tự, có thể null | Tên chủ tài khoản ngân hàng |
| 5 | `macDinh` | boolean | True / False, mặc định `false` | Cờ tài khoản nhận tiền mặc định |

- **Quan hệ**: `NguoiDung` (1) --- (1..*) `TaiKhoanNganHang`
- **Phương thức**: `+ taiKhoanNganHang(soTaiKhoan, tenNganHang)`, `+ toString(): String`

---

### 4. `PhongTro`
| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `maPhongTro` | String | `^PT\d{12}$` (Đúng 14 ký tự định dạng `PTddMMyyyyXXXX`) | Tiền tố `PT` + Ngày-Tháng-Năm (`ddMMyyyy`) + 4 số thứ tự (`XXXX`) |
| 2 | `chuPhongTro` | ChuTro | Không được rỗng | Chủ sở hữu phòng trọ |
| 3 | `giaThue` | long | `>= 0` | Giá thuê mỗi tháng |
| 4 | `dienTich` | int | `>= 0` | Diện tích ($m^2$) |
| 5 | `hinhAnh` | List\<HinhAnh\> | Tối thiểu 1 ảnh đại diện | Danh sách ảnh chụp phòng |
| 6 | `moTa` | String | Cho phép rỗng | Mô tả chi tiết phòng trọ |
| 7 | `soNguoi` | int | `>= 0` | Số lượng người ở tối đa |
| 8 | `loaiPhong` | LoaiPhongTro | Không được rỗng | Loại hình phòng trọ |
| 9 | `thoiGianDang`| LocalDateTime | Không được rỗng | Thời điểm đăng tin |
| 10| `trangThai` | TrangThaiPhongTro | `HUY`, `CHO_DUYET`, `DA_DUYET`, `HOAN_THANH` | Trạng thái tin phòng |
| 11| `dsDanhGia` | List\<DanhGia\> | Có thể rỗng | Danh sách đánh giá phòng |
| 12| `kinhDo` | String | Tọa độ kinh độ (Longitude) hợp lệ | Tọa độ bản đồ |
| 13| `viDo` | String | Tọa độ vĩ độ (Latitude) hợp lệ | Tọa độ bản đồ |
| 14| `diaChi` | String | Không được rỗng | Địa chỉ cụ thể |
| 15| `cocPhong` | long | `>= 0` | Tiền cọc hợp đồng thuê phòng |
| 16| `tamAn` | boolean | True / False, mặc định `false` | Chủ trọ chủ động tạm ẩn tin khỏi tìm kiếm |
| 17| `giaDien` | Long | `>= 0`, mặc định `0` | Giá điện (VNĐ/kWh) |
| 18| `giaNuoc` | GiaNuoc (`@Embedded`) | `gia >= 0`, `theoNguoi` (boolean) | Giá nước (theo m³ hoặc theo người) |

- **Phương thức**:
  - `+ phongTro(maPhongTro, chuPhongTro, giaThue, dienTich, hinhAnh, moTa, soNguoi, loaiPhong, thoiGianDang, trangThai, dsDanhGia, kinhDo, viDo, diaChi, coc)`
  - `+ toString(): String`

---

### 5. `LoaiPhongTro`
| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `maLPT` | String | `^LPT\d{3}$` (Đúng 6 ký tự: `LPT` + 3 số) | Mã loại phòng (ví dụ: `LPT001`) |
| 2 | `tenLoaiPhongTro`| String | Không được rỗng | Tên loại phòng (Ví dụ: Ký túc xá, Căn hộ mini) |
| 3 | `moTa` | String | Cho phép rỗng | Mô tả đặc điểm loại phòng |

- **Quan hệ**: 
  - `LoaiPhongTro` (1) --- (0..n) `PhongTro`
  - `LoaiPhongTro` (1) --- (1) `Coc` (Mỗi loại phòng có đúng 1 mức cọc xem tương ứng)
- **Phương thức**: `+ loaiPhongTro(maLPT, tenLoaiPhongTro, moTa)`, `+ toString(): String`

---

### 6. `Coc` (Mức cọc xem phòng)
| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `maCoc` | String | Không được rỗng, định dạng `^COC\d{3,}$` | Mã định danh mức cọc |
| 2 | `soTienCoc` | int | `> 0` | Cước cọc xem phòng quy định theo loại phòng |
| 3 | `loaiPhong` | LoaiPhongTro | Quan hệ 1 - 1 | Loại phòng áp dụng |

- **Quan hệ**: `Coc` (1) --- (1) `LoaiPhongTro`, `Coc` (1) --- (1) `PhiThu`

---

### 7. `PhiThu` (Phí dịch vụ trích lại cho hệ thống)
| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `maPhiThu` | String | Không được rỗng, định dạng `^PT\d{3,}$` | Mã định danh mức phí |
| 2 | `coc` | Coc | Quan hệ 1 - 1 với Coc | Mức cọc tương ứng |
| 3 | `phi` | int | `>= 0` và `< soTienCoc` | Phí hoa hồng hệ thống trích lại khi thuê phòng thành công |

- **Quan hệ**: `PhiThu` (1) --- (1) `Coc`

---

### 8. `PhieuDatLich`
| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `maDatLich` | String | `^DL\d{8}\d{4}$` (Định dạng `DL` + `yyyyMMdd` + `XXXX`, 14 ký tự; tương thích mã cũ 3 số cuối `^DL\d{8}\d{3,4}$`) | Mã phiếu đặt lịch |
| 2 | `khachHang` | NguoiDung | Không được rỗng | Khách hàng đặt lịch hẹn xem (NguoiDung) |
| 3 | `phongTro` | PhongTro | Không được rỗng | Phòng trọ được hẹn xem |
| 4 | `ngayHen` | LocalDateTime | `>= LocalDateTime.now()` | Thời gian hẹn gặp |
| 5 | `thoiGianDat` | LocalDateTime | Không được rỗng | Thời điểm gửi yêu cầu đặt lịch hẹn |
| 6 | `trangThai` | TrangThaiDatLich | `CHO_XAC_NHAN`, `HUY`, `XAC_NHAN`, `HOAN_THANH` | Trạng thái lịch |
| 7 | `coc` | long | `> 0` | Lấy từ `Coc.soTienCoc` theo `LoaiPhongTro` |
| 8 | `phiThu` | long | `>= 0` | Lấy từ `PhiThu.phi` tương ứng |
| 9 | `daNhanLaiCoc` | Boolean | True / False, mặc định `false` | Khách hàng xác nhận đã nhận lại cọc từ Chủ trọ |
| 10| `khachHangDongY`| Boolean | `null` (chưa chọn), `true` (thuê), `false` (không thuê) | Quyết định thuê của Khách hàng |
| 11| `chuTroDongY` | Boolean | `null` (chưa chọn), `true` (đồng ý), `false` (từ chối) | Quyết định cho thuê của Chủ trọ |
| 12| `liDoHuy` | String | Cho phép rỗng, bắt buộc khi hủy lịch | Lý do hủy lịch |

- **Phương thức**:
  - `+ phieuDatLich(maDatLich, khachHang, phongTro, ngayHen, trangThai, liDoHuy, coc, phiThu, daNhanLaiCoc, khachHangDongY, chuTroDongY)`
  - `+ toString(): String`

---

### 9. `HinhAnh`
| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `maHinhAnh` | String | Không được rỗng | Mã hình ảnh |
| 2 | `phongTro` | PhongTro | Không được rỗng | Phòng trọ sở hữu ảnh |
| 3 | `url` | String | URL CDN/Cloudinary hợp lệ | Đường dẫn ảnh |
| 4 | `thuTuAnh` | int | `>= 0` | Thứ tự hiển thị |
| 5 | `laDaiDien` | boolean | True / False | Cờ ảnh đại diện chính |

- **Phương thức**: `+ hinhAnh(...)`, `+ toString(): String`

---

### 10. `TienIch`
| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `maTienIch` | String | `^TI\d{4}$` (Đúng 6 ký tự: `TI` + 4 số) | Mã tiện ích (ví dụ: `TI0001`) |
| 2 | `tenTienIch` | String | Không được rỗng | Tên tiện ích (Điều hòa, Nóng lạnh, Máy giặt...) |
| 3 | `moTa` | String | Cho phép rỗng | Mô tả tiện ích |

- **Phương thức**: `+ tienIch(maTienIch, tenTienIch, moTa)`, `+ toString(): String`

---

### 11. `TienIchPhong` (Bảng trung gian n - n giữa PhongTro và TienIch)
*Trong cơ sở dữ liệu là bảng liên kết `tien_ich_phong`, ánh xạ JPA qua `@ManyToMany` + `@JoinTable` tại `PhongTro.dsTienIch`.*

| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `phongTro` | PhongTro | Không được rỗng | Phòng trọ |
| 2 | `tienIch` | TienIch | Không được rỗng | Tiện ích được trang bị |

- **Phương thức**: `+ tienIchPhong(phongTro, tienIch)`, `+ toString(): String`

---

### 12. `PhongYeuThich` (Bảng trung gian n - n giữa NguoiDung và PhongTro)
*Trong cơ sở dữ liệu là bảng liên kết `phong_yeu_thich`, ánh xạ JPA qua `@ManyToMany` + `@JoinTable` tại `NguoiDung.dsYeuThich`.*

| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `khachHang` | NguoiDung | Không được rỗng | Người dùng lưu yêu thích |
| 2 | `phongTro` | PhongTro | Không được rỗng | Phòng trọ được yêu thích |

- **Phương thức**: `+ danhSachYeuThich(khachHang, phongTro)`, `+ toString(): String`

---

### 13. `DanhGia`
| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `maDanhGia` | String | Không được rỗng | Mã đánh giá |
| 2 | `diem` | int | Từ `1` đến `5` sao | Điểm đánh giá |
| 3 | `noiDung` | String | Cho phép rỗng | Nội dung nhận xét |
| 4 | `ngayDanhGia` | LocalDateTime | Không được rỗng | Thời điểm gửi đánh giá |
| 5 | `nguoiDung` | NguoiDung | Không được rỗng | Người viết đánh giá |
| 6 | `phongTro` | PhongTro | Không được rỗng | Phòng trọ được đánh giá |

- **Phương thức**: `+ DanhGia(...)`, `+ toString(): String`

---

### 14. `PhieuKhieuNai`
| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `maKhieuNai` | String | Không được rỗng | Mã phiếu khiếu nại |
| 2 | `nguoiGui` | NguoiDung | Không được rỗng | Người gửi khiếu nại |
| 3 | `vanDe` | String | Không được rỗng | Nội dung khiếu nại |
| 4 | `doiTuongKhieuNai` | NguoiDung | Không được rỗng | Người bị khiếu nại |
| 5 | `nguoiDuyet` | NguoiDung | Có thể null khi mới tạo | Admin tiếp nhận xử lý (`vaiTro = QUAN_TRI`) |
| 6 | `hinhAnh` | String | URL hợp lệ, có thể rỗng | Hình ảnh bằng chứng vi phạm |
| 7 | `ngayGui` | LocalDateTime | Không được rỗng | Thời điểm gửi |
| 8 | `trangThai` | TrangThaiKhieuNai | `CHO_DUYET`, `DANG_XU_LY`, `DA_XU_LI` | Tiến trình giải quyết |
| 9 | `mucDoUuTien` | int | `>= 1` | Mức ưu tiên xử lý |
| 10| `mucDoViPham` | MucDoViPham | `NHE`, `TRUNG_BINH`, `NANG` | Mức độ vi phạm bị kết luận |
| 11| `ketQua` | String | Cho phép rỗng | Kết luận / Phương án xử lý của Admin |

- **Phương thức**: `+ phieuKhieuNai(...)`, `+ toString(): String`

---

### 15. `GiaoDich`
| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---|
| 1 | `maGiaoDich` | String | `^GD\d{8}\d{4}$` (Định dạng `GD` + `yyyyMMdd` + `XXXX`, 14 ký tự; tương thích mã cũ 3 số cuối `^GD\d{8}\d{3,4}$`) | Mã giao dịch tiền tệ |
| 2 | `nguoiDung` | NguoiDung | Không được rỗng | Tài khoản thực hiện / nhận biến động giao dịch |
| 3 | `soTien` | long | `> 0` | Số tiền giao dịch |
| 4 | `loaiGiaoDich` | String | Ví dụ: `COC_XEM_PHONG`, `HOAN_COC`, `THU_HOA_HONG`, `RUT_TIEN` | Loại giao dịch |
| 5 | `noiDung` | String | Mô tả giao dịch | Nội dung thanh toán |
| 6 | `phieuDatLich` | PhieuDatLich | Có thể null (`ma_dat_lich`) | Phiếu đặt lịch liên quan (phục vụ đối soát) |
| 7 | `maThamChieuNganHang` | String | Tối đa 100 ký tự, có thể null | Mã giao dịch/ref ngân hàng khi rút/hoàn tiền |
| 8 | `nganHangNhan` | String | Tối đa 100 ký tự, có thể null | Tên ngân hàng nhận |
| 9 | `taiKhoanNhan` | String | Tối đa 50 ký tự, có thể null | Số tài khoản nhận |
| 10| `tenNguoiNhan` | String | Tối đa 100 ký tự, có thể null | Họ tên người nhận |
| 11| `cocGoc` | Long | Có thể null | Tiền cọc gốc tại thời điểm đối soát |
| 12| `phiHoaHong` | Long | Có thể null | Phí hoa hồng trích lại tại thời điểm đối soát |
| 13| `ngayGiaoDich`| LocalDateTime | Không được rỗng | Thời gian giao dịch |
| 14| `trangThai` | TrangThaiGD | `CHO_THANH_TOAN`, `THANH_CONG`, `THAT_BAI`, `HOAN_TIEN` | Trạng thái giao dịch |

- **Phương thức**: `+ giaoDich()`, `+ toString(): String`

---

### 16. `YeuCauChuTro` (Hồ sơ đăng ký / Nâng cấp làm Chủ trọ)
| STT | Thuộc tính | Kiểu dữ liệu | Ràng buộc & Regex | Ghi chú |
|:---:|:---|:---|:---|:---:|
| 1 | `maYeuCau` | String | `^YC\d{8}\d{4,6}$` (Sinh mới `YC` + `ddMMyyyy` + `XXXX`, 14 ký tự) | Mã yêu cầu nâng cấp |
| 2 | `nguoiDung` | NguoiDung | Không được rỗng | Người dùng yêu cầu làm Chủ trọ |
| 3 | `cccd` | String | `^\d{12}$` | Số CCCD người yêu cầu |
| 4 | `anhCccdTruoc` | String | URL Cloudinary | Ảnh mặt trước CCCD |
| 5 | `anhCccdSau` | String | URL Cloudinary | Ảnh mặt sau CCCD |
| 6 | `tenNganHang` | String | Không được rỗng | Tên ngân hàng nhận thanh toán |
| 7 | `soTaiKhoan` | String | `^\d{6,20}$` | Số tài khoản ngân hàng |
| 8 | `tenChuTaiKhoan` | String | Không được rỗng | Họ tên chủ tài khoản (đối chiếu CCCD) |
| 9 | `ngayGui` | LocalDateTime | Không được rỗng | Thời điểm gửi đơn |
| 10| `ngayDuyet` | LocalDateTime | Có thể rỗng | Thời điểm Admin xử lý |
| 11| `trangThai` | TrangThaiYeuCauChuTro | `CHO_DUYET`, `DA_DUYET`, `TU_CHOI` | Trạng thái xét duyệt |
| 12| `lyDoTuChoi` | String | Bắt buộc khi từ chối | Lý do không phê duyệt hồ sơ |

- **Phương thức**: `+ yeuCauChuTro()`, `+ toString(): String`

---

## 3.B. CÁC THỰC THỂ MỞ RỘNG & HẠ TẦNG (BỔ SUNG QUA FLYWAY)

*Các bảng/class dưới đây mở rộng từ 16 Class cốt lõi trên Class Diagram để phục vụ phạt/uy tín, lịch sử biểu phí, AI Tracking, Vector Search và Tour 360°:*

1. **`LichSuDiemUyTin`** (`lich_su_diem_uy_tin` - V17):
   - Thuộc tính: `id` (Long), `chuTro` (`ChuTro`), `bienDong` (Integer), `diemTruoc` (Integer), `diemSau` (Integer), `loaiSuKien` (String, max 50), `maThamChieu` (String, max 64, nullable), `lyDo` (String, max 500), `thoiGian` (LocalDateTime).
2. **`LichSuBieuPhi`** (`lich_su_bieu_phi` - V18):
   - Thuộc tính: `id` (Long), `maLpt` (String), `tenLoaiPhong` (String), `cocCu` (Integer), `cocMoi` (Integer), `phiCu` (Integer), `phiMoi` (Integer), `lyDo` (String, max 500), `nguoiSua` (String, max 150), `thoiGian` (LocalDateTime).
3. **`PhongTroTour360`** (`phong_tro_tour_360` - V13):
   - Thuộc tính: `maTour` (String), `phongTro` (`PhongTro`, nullable), `chuTro` (`ChuTro`), `startNodeId` (String), `tourConfigJson` (MEDIUMTEXT), `nodeCount` (Integer), `createdAt` (LocalDateTime), `updatedAt` (LocalDateTime).
4. **`AiUsageLog`** (`ai_usage_log` - V15, V16):
   - Thuộc tính: `id` (Long), `traceId`, `feature`, `intent`, `searchMode`, `model`, `isFallback`, `cacheHit`, `maNguoiDung` (14 ký tự), `maPhongTro` (14 ký tự, V16), `promptTokens`, `completionTokens`, `thoughtTokens`, `totalTokens`, `latencyMs`, `status`, `errorCode`, `metadataSummary`, `createdAt`.
5. **`GiaNuoc`** (`@Embeddable` nhúng vào `phong_tro` - V14):
   - Thuộc tính: `gia` (`gia_nuoc_gia`, Long `>= 0`), `theoNguoi` (`gia_nuoc_theo_nguoi`, Boolean: `false` = theo m³, `true` = theo người).
6. **`PhongTroVector`** (`phong_tro_vector` - V8):
   - Thuộc tính: `maPhongTro` (String), `contentHash` (String, 64), `embeddingJson` (MEDIUMTEXT), `createdAt`, `updatedAt`.

---

## 4. ĐẶC TẢ CHI TIẾT 7 ENUM HỆ THỐNG

1. **`VaiTro`**: `QUAN_TRI` (Admin), `KHACH_HANG` (Người dùng/Khách hàng tìm phòng).
2. **`TrangThaiPhongTro`**:
   - `CHO_DUYET`: Phòng mới đăng, chờ Admin duyệt.
   - `DA_DUYET`: Phòng đã duyệt, hiển thị công khai tìm kiếm.
   - `HOAN_THANH`: Phòng đã được thuê thành công (ẩn khỏi tìm kiếm).
   - `HUY`: Bị từ chối duyệt hoặc gỡ bỏ vi phạm.
3. **`TrangThaiDatLich`**:
   - `CHO_XAC_NHAN`: Lịch hẹn vừa tạo và tạm giữ cọc giữ chân xem phòng (`coc`), chờ Chủ trọ chấp nhận.
   - `XAC_NHAN`: Chủ trọ đã xác nhận lịch xem; đến hẹn gặp mặt trả cọc trực tiếp (`daNhanLaiCoc`) và chờ hai bên xác nhận kết quả (`khachHangDongY`, `chuTroDongY`).
   - `HOAN_THANH`: Cả hai bên cùng xác nhận thuê thành công (`khachHangDongY = true` và `chuTroDongY = true`), sàn trích thu hoa hồng `phiThu`.
   - `HUY`: Lịch hẹn bị hủy (do các bên hủy hẹn hoặc có ít nhất 1 bên chọn không thuê).
4. **`TrangThaiKhieuNai`**:
   - `CHO_DUYET`: Khiếu nại mới nộp.
   - `DANG_XU_LY`: Đang tiến hành xác minh.
   - `DA_XU_LI`: Đã có phương án giải quyết dứt điểm.
5. **`MucDoViPham`**: `NHE` (Cảnh cáo), `TRUNG_BINH` (Trừ điểm uy tín, hạn chế đăng tin), `NANG` (Khóa tài khoản).
6. **`TrangThaiGD`**: `CHO_THANH_TOAN`, `THANH_CONG`, `THAT_BAI`, `HOAN_TIEN`.
7. **`TrangThaiYeuCauChuTro`**: `CHO_DUYET` (Đang chờ Admin duyệt), `DA_DUYET` (Đã cấp quyền Chủ trọ), `TU_CHOI` (Bị từ chối kèm lý do).

---

## 5. QUY CHUẨN KỸ THUẬT BẮT BUỘC (TECHNICAL ARCHITECTURE STANDARDS)

### 5.1. Chuẩn hóa Phản hồi API (`ApiResponse<T>`):
Toàn bộ các Controller khi trả dữ liệu về cho Frontend (Web & Mobile) **BẮT BUỘC** phải bọc qua lớp `com.innfinder.backend.dto.response.ApiResponse<T>`:

- **Thành công**:
```json
{
  "success": true,
  "message": "Thông báo thành công bằng tiếng Việt",
  "data": { ... },
  "timestamp": "2026-11-04T19:00:00"
}
```

- **Thất bại / Có lỗi**:
```json
{
  "success": false,
  "message": "Mô tả nguyên nhân lỗi cụ thể",
  "data": null,
  "timestamp": "2026-11-04T19:00:00"
}
```

### 5.2. Chuẩn hóa Xử lý lỗi (Exception Handling):
- Nghiêm cấm ném `RuntimeException` chung chung với text tiếng Anh.
- Mọi lỗi nghiệp vụ trong Service phải định nghĩa trong `ErrorCode` (Enum) và ném qua:
  ```java
  throw new AppException(ErrorCode.<TEN_MA_LOI>);
  ```
- Bộ lọc `GlobalExceptionHandler` (`@RestControllerAdvice`) sẽ tự động đón bắt và chuyển đổi thành `ApiResponse.error(...)` với HTTP Status tương ứng.

### 5.3. Chuẩn hóa Bảo mật & Ngữ cảnh người dùng (Security Context):
- Mọi API yêu cầu người dùng đăng nhập phải lấy thông tin từ chuỗi JWT Token qua:
  ```java
  String username = SecurityUtils.getCurrentUsername();
  ```
- **Tuyệt đối KHÔNG truyền `maNguoiDung` qua Request Body hoặc Query Param** ở các API cá nhân để triệt tiêu lỗ hổng bảo mật giả mạo danh tính (IDOR).

### 5.4. Quy tắc Database & Flyway:
- Schema hiện tại đã được quản lý tuần tự từ `V1` đến **`V18`**. Mọi thay đổi bảng, thêm cột/index/view mới bắt buộc phải tạo file Flyway migration mới từ `V19__...sql` trở đi.
- Tuyệt đối không sửa file migration cũ đã commit và chạy.
- Các View & Index tối ưu trọng yếu đang có hiệu lực:
  - View `v_thong_ke_ngan_kho` (V9): tổng hợp thời gian thực doanh thu sàn, quỹ tạm giữ cọc, tổng số dư ví chủ trọ, quỹ chờ rút và số lệnh rút chờ duyệt.
  - Covering indexes trên `phieu_dat_lich`, `giao_dich`, `phong_tro`, `nguoi_dung` (V9), `ai_usage_log` (V15, V16), `lich_su_diem_uy_tin` (V17) và `lich_su_bieu_phi` (V18).

### 5.5. Quy chuẩn Nghiệp vụ Doanh thu, Ngân khố & Thống kê:
- **Doanh thu hệ thống (Platform Revenue)**: Sàn thu phí hoa hồng giới thiệu thuê thành công. Doanh thu được tính bằng:
  ```sql
  SELECT COALESCE(SUM(p.phi_thu), 0) FROM phieu_dat_lich p WHERE p.trang_thai = 'HOAN_THANH';
  ```
- **Bảng `giao_dich`**: Chỉ là sổ cái ghi nhận dòng tiền đối soát qua ví (tạm giữ cọc, hoàn tiền cọc, chuyển tiền cọc cho chủ trọ, rút tiền). Tuyệt đối **KHÔNG dùng `giao_dich` để tính doanh thu** của hệ thống.
- **Đối soát Ngân khố (Admin Statistics / `v_thong_ke_ngan_kho`)**:
  - `tongQuyHeThong = quyTamGiuCoc + tongSoDuViChuTro + quyChoRut` (tổng nghĩa vụ tài chính thuộc người dùng đang lưu giữ trên sàn).
  - `tongQuyThucTe = tongQuyHeThong + tongDoanhThu` (tổng tiền thực tế trong két).
- **Thống kê Phễu chuyển đổi & AI Tracking (`ai_usage_log`)**:
  - Theo dõi các sự kiện `AI_SEARCH`, `RECOMMEND_IMPRESSION`, `RECOMMEND_CLICK`, `ROOM_VIEW`, `TOUR_360_VIEW` gắn với `ma_phong_tro` (V16) để tính CTR gợi ý, tỷ lệ chốt từ đặt lịch/xem thực tế, ma trận Cung–Cầu–Hoa hồng theo loại phòng (`AdminService`) và phân tích hiệu suất cho Chủ trọ (`LandlordAnalyticsService`).

---

## 6. QUY CHUẨN ĐỒNG NHẤT WEB FRONTEND & PHÂN CÔNG PHÁT TRIỂN 4 THÀNH VIÊN

Để đảm bảo toàn bộ 4 thành viên nhóm (và các AI Agent trợ lý tương ứng) làm việc song song **tuyệt đối không xung đột mã nguồn (Zero Git Conflict)**, toàn bộ dự án Web tuân thủ nghiêm ngặt các quy định sau:

### 6.1. Cấu trúc Thư mục Chuẩn Hóa (`web/src/`):
```
web/src/
├── api/                   # Cấu hình HTTP Client, Interceptor tập trung (axiosClient.ts)
├── assets/                # Hình ảnh thương hiệu tĩnh (logo.png, logo-badge.png, logo-icon.png)
├── components/            # Component tái sử dụng theo ngữ cảnh & dùng chung
│   ├── booking/           # [Thành viên 3] AppointmentCard, RentalTimeline, TimeSlotPicker, Modals đặt lịch
│   ├── charts/            # [Dùng chung] PlatformRevenueChart (Recharts doanh thu hoa hồng sàn)
│   ├── common/            # [Dùng chung] Header, Footer, Modal, LoadingSpinner, EmptyState
│   ├── landlord/          # [Thành viên 4] LandlordHeader, LandlordSidebar, Modals quản lý phòng/ví/lịch
│   ├── map/               # [Dùng chung] RoomMap, MapPicker (Leaflet định vị tọa độ kinhDo/viDo)
│   └── room/              # [Thành viên 2] RoomCard, PopularAreaCard, FilterModal
├── constants/             # Hằng số toàn cục (banks.ts, navigation.ts, roles.ts)
├── layouts/               # Master Layouts theo từng vai trò / ngữ cảnh
│   ├── AuthLayout.tsx     # Layout đăng nhập / đăng ký (2 cột hiện đại)
│   ├── CustomerLayout.tsx # Layout cổng người dùng thuê (Header + Tenant Sidebar)
│   ├── AdminLayout.tsx    # Layout Cổng quản trị Admin Console (Admin Sidebar + Topbar)
│   └── LandlordLayout.tsx # Layout Cổng Chủ trọ (Landlord Sidebar + Header)
├── pages/                 # Màn hình chức năng, phân chia theo Domain & Thành viên phụ trách
│   ├── auth/              # [Thành viên 1] LoginPage, RegisterPage, ForgotPasswordPage
│   ├── admin/             # [Thành viên 1] Dashboard, Users, Posts, Viewings, Transactions, Reviews, ComplaintsAdmin, Categories, Statistics
│   ├── customer/          # [Thành viên 1, 2, 3] Màn hình khách thuê (chi tiết theo phân công Mục 6.2)
│   └── landlord/          # [Thành viên 4] Dashboard, Rooms, CreateRoom (Wizard 5 bước), Appointments, Wallet, ReviewsComplaints
├── routes/                # Cấu hình định tuyến tập trung
│   ├── index.tsx          # Toàn bộ Route Tree của ứng dụng Web
│   └── ProtectedRoute.tsx # Route Guard kiểm tra Auth, Role (QUAN_TRI, KHACH_HANG) & cờ chuTro
├── services/              # Lớp giao tiếp API Backend theo từng Domain
│   ├── authUser.service.ts      # [Thành viên 1] Đăng nhập, đăng ký, hồ sơ, ngân hàng, nâng cấp chủ trọ
│   ├── admin.service.ts         # [Thành viên 1] Nghiệp vụ Admin Console
│   ├── upload.service.ts        # [Thành viên 1] Upload hình ảnh Cloudinary
│   ├── room.service.ts          # [Thành viên 2] Tìm kiếm, lọc, danh mục & chi tiết phòng
│   ├── favorite.service.ts      # [Thành viên 2] Yêu thích phòng trọ (/api/favorites)
│   ├── appointment.service.ts   # [Thành viên 3] Đặt lịch xem, cọc giữ chân, quyết định thuê
│   ├── transaction.service.ts   # [Thành viên 3] Lịch sử sổ cái ví, yêu cầu rút tiền
│   ├── review.service.ts        # [Thành viên 3] Đánh giá chất lượng phòng
│   └── landlord.service.ts      # [Thành viên 4] Quản lý phòng chủ trọ, duyệt lịch, quyết định cho thuê, ví chủ trọ
├── store/                 # Zustand Stores quản lý State Client
│   ├── useAuthStore.ts          # [Thành viên 1] Quản lý Auth State, Token, User Info (persist)
│   ├── useNotificationStore.ts  # [Thành viên 1] Quản lý Thông báo người dùng (persist)
│   ├── useRoomFilterStore.ts    # [Thành viên 2] State bộ lọc tìm kiếm phòng trọ
│   ├── useFavoriteStore.ts      # [Thành viên 2] State đồng bộ danh sách phòng yêu thích
│   ├── useBookingStore.ts       # [Thành viên 3] State tiến trình đặt lịch & cọc giữ chân
│   └── useLandlordStore.ts      # [Thành viên 4] State quản lý danh sách phòng & lịch hẹn của chủ trọ
├── types/                 # Định nghĩa TypeScript Interface & DTO
│   ├── api.types.ts             # ApiResponse<T>, PageResponse<T>
│   ├── auth-user.types.ts       # UserProfile, LoginRequest, RegisterRequest, UpgradeLandlordRequest
│   ├── admin.types.ts           # Admin Dashboard, User Mgmt, Platform Revenue stats
│   ├── room.types.ts            # PhongTro, LoaiPhongTro, TienIch, FilterCriteria
│   ├── booking.types.ts         # PhieuDatLich, Coc, QuyTrinhThue
│   ├── transaction.types.ts     # GiaoDich, RutTien, NganHang
│   ├── review.types.ts          # DanhGia, ReviewCreatePayload
│   └── landlord.types.ts        # ChuTroProfile, RoomCreateRequest, LandlordStats
└── utils/                 # Hàm tiện ích dùng chung
    ├── formatters.ts      # formatVND, formatVNDShort, formatDate, formatDateTime, formatPhoneNumber
    └── validators.ts      # Zod Schemas đồng bộ 100% Regex với Backend
```

### 6.2. Ma trận Phân công Trách nhiệm & Biên giới File/Route 4 Thành viên (Zero Conflict):

| Thành viên | Vai trò & Trách nhiệm chính | Thư mục & File độc quyền sở hữu | Danh sách Routes phụ trách |
|:---|:---|:---|:---|
| **Thành viên 1**<br>*(Tech Lead / Core)* | **Hạ tầng, Auth, Hồ sơ, Khiếu nại & Toàn bộ Admin Console**<br>- Base architecture, Axios Client, Layouts chung, Routing base, Constants, Validators<br>- Auth (Login, Register 2-step Wizard, Forgot password)<br>- Profile & Quản lý Tài khoản ngân hàng, Nâng cấp Chủ trọ (`YeuCauChuTro`), Thông báo, Khiếu nại<br>- Toàn bộ 9 phân hệ Admin Console: Thống kê doanh thu sàn chuẩn (`SUM phiThu HOAN_THANH`), Kiểm duyệt phòng trọ, Giám sát lịch xem, Quản lý tài khoản người dùng & duyệt CCCD Chủ trọ, Sổ cái giao dịch, Kiểm duyệt đánh giá, Giải quyết khiếu nại & Vi phạm, Quản lý danh mục loại phòng/cọc/phí/tiện ích, Báo cáo & Thống kê kinh doanh. | `web/src/pages/auth/*`<br>`web/src/pages/admin/*`<br>`web/src/pages/customer/ProfilePage.tsx`<br>`web/src/pages/customer/NotificationsPage.tsx`<br>`web/src/pages/customer/ComplaintsPage.tsx`<br>`web/src/services/authUser.service.ts`<br>`web/src/services/admin.service.ts`<br>`web/src/services/upload.service.ts`<br>`web/src/store/useAuthStore.ts`<br>`web/src/store/useNotificationStore.ts`<br>`web/src/types/auth-user.types.ts`<br>`web/src/types/admin.types.ts` | `/login`<br>`/register`<br>`/forgot-password`<br>`/profile`<br>`/notifications`<br>`/complaints`<br>`/admin/dashboard`<br>`/admin/users`<br>`/admin/posts`<br>`/admin/viewings`<br>`/admin/transactions`<br>`/admin/reviews`<br>`/admin/complaints`<br>`/admin/categories`<br>`/admin/statistics` |
| **Thành viên 2**<br>*(Discovery & Details)* | **Khám phá, Tìm kiếm & Chi tiết Phòng trọ**<br>- Trang chủ khách hàng & Banner tìm kiếm nổi bật (kèm hỗ trợ tìm kiếm ngữ nghĩa AI)<br>- Bộ lọc phòng trọ đa tiêu chí (khoảng giá, diện tích, vị trí, mã tiện ích `TIxxxx`, loại phòng `LPTxxx`)<br>- Tích hợp bản đồ Leaflet (`RoomMap`) định vị tọa độ kinh độ/vĩ độ phòng trọ<br>- Trang chi tiết phòng trọ: Carousel hình ảnh thực tế, thông tin giá thuê, tiền cọc hợp đồng (`cocPhong`), mức cọc giữ chân xem phòng (`soTienCoc`), danh sách tiện ích, widget uy tín chủ trọ (`diemUyTin`), danh sách đánh giá<br>- Quản lý danh sách phòng yêu thích (`PhongYeuThich`). | `web/src/pages/customer/HomePage.tsx`<br>`web/src/pages/customer/SearchPage.tsx`<br>`web/src/pages/customer/RoomDetailPage.tsx`<br>`web/src/pages/customer/FavoritesPage.tsx`<br>`web/src/components/room/*`<br>`web/src/services/room.service.ts`<br>`web/src/services/favorite.service.ts`<br>`web/src/store/useRoomFilterStore.ts`<br>`web/src/store/useFavoriteStore.ts`<br>`web/src/types/room.types.ts` | `/` (Trang chủ)<br>`/search` (Tìm kiếm phòng)<br>`/room/:id` (Chi tiết phòng)<br>`/favorites` (Phòng yêu thích) |
| **Thành viên 3**<br>*(Booking & Financials)* | **Đặt lịch xem phòng, Cọc giữ chân, Quyết định thuê & Đánh giá**<br>- Luồng đặt lịch xem phòng (`SchedulePage`) & nộp cọc giữ chân (`DepositPaymentPage`) theo từng loại phòng<br>- Quản lý danh sách phiếu hẹn xem phòng (`PhieuDatLich`) phía khách hàng<br>- Màn hình xác nhận đã nhận lại cọc từ chủ trọ (`daNhanLaiCoc`) và quyết định độc lập (`khachHangDongY`: Thuê / Không thuê)<br>- Quản lý ví khách thuê (`WalletPage`) & sổ cái lịch sử giao dịch (`TransactionsPage`, `TransactionDetailPage`)<br>- Form đánh giá chất lượng phòng sau khi xem (`ReviewPage`). | `web/src/pages/customer/SchedulePage.tsx`<br>`web/src/pages/customer/DepositPaymentPage.tsx`<br>`web/src/pages/customer/AppointmentsPage.tsx`<br>`web/src/pages/customer/AppointmentDetailPage.tsx`<br>`web/src/pages/customer/RentalsPage.tsx`<br>`web/src/pages/customer/WalletPage.tsx`<br>`web/src/pages/customer/TransactionsPage.tsx`<br>`web/src/pages/customer/TransactionDetailPage.tsx`<br>`web/src/pages/customer/ReviewPage.tsx`<br>`web/src/components/booking/*`<br>`web/src/services/appointment.service.ts`<br>`web/src/services/transaction.service.ts`<br>`web/src/services/review.service.ts`<br>`web/src/store/useBookingStore.ts`<br>`web/src/types/booking.types.ts`<br>`web/src/types/transaction.types.ts`<br>`web/src/types/review.types.ts` | `/appointments`<br>`/appointments/schedule/:roomId`<br>`/appointments/deposit/:appointmentId`<br>`/appointments/:id`<br>`/rentals`<br>`/wallet`<br>`/transactions`<br>`/transactions/:transactionId`<br>`/reviews/create/:roomId` |
| **Thành viên 4**<br>*(Landlord Portal)* | **Cổng Quản lý Chủ trọ (Landlord Portal)**<br>- Layout dành riêng cho Chủ trọ (`LandlordLayout`, `LandlordHeader`, `LandlordSidebar`)<br>- Bảng điều khiển Chủ trọ (thống kê phòng, lịch hẹn chờ duyệt, số dư ví `soDu`, điểm uy tín `diemUyTin`)<br>- Quản lý danh sách tin đăng phòng trọ (thêm, sửa, ẩn/hiện, theo dõi trạng thái duyệt)<br>- Wizard 5 bước Đăng tin phòng trọ mới chuẩn UI (Thông tin cơ bản ➔ Vị trí/Bản đồ `MapPicker` ➔ Tiện ích ➔ Hình ảnh ➔ Giá thuê & Tiền cọc hợp đồng)<br>- Quản lý lịch hẹn xem phòng chuẩn Swimlane 2.3: Xác nhận lịch, chờ khách xác nhận `daNhanLaiCoc`, quyết định độc lập (`chuTroDongY`: Cho thuê / Từ chối)<br>- Quản lý ví chủ trọ, rút tiền về ngân hàng liên kết & xem đánh giá/khiếu nại. | `web/src/layouts/LandlordLayout.tsx`<br>`web/src/pages/landlord/*`<br>`web/src/components/landlord/*`<br>`web/src/services/landlord.service.ts`<br>`web/src/store/useLandlordStore.ts`<br>`web/src/types/landlord.types.ts` | `/landlord/dashboard`<br>`/landlord/rooms`<br>`/landlord/rooms/create`<br>`/landlord/rooms/edit/:id`<br>`/landlord/appointments`<br>`/landlord/wallet`<br>`/landlord/reviews` |

### 6.3. Quy tắc Biên dịch & Code Style Web Bắt buộc (Strict Rules):
1. **Bắt buộc sử dụng `import type` (`verbatimModuleSyntax: true`)**:
   - Khi import bất kỳ Interface, Type alias, hoặc DTO nào từ file khác, **bắt buộc** phải có từ khóa `type`:
     ```typescript
     // ĐÚNG:
     import type { UserProfile, ApiResponse } from '@/types/api.types';
     // SAI (Gây lỗi TS1484 khi build):
     import { UserProfile, ApiResponse } from '@/types/api.types';
     ```
2. **Không biến / import thừa (`noUnusedLocals: true`, `noUnusedParameters: true`)**:
   - Lệnh build `tsc -b && vite build` sẽ dừng ngay lập tức nếu phát hiện bất kỳ biến hoặc import không được sử dụng (Lỗi TS6133). Tuyệt đối clean code trước khi commit và push git.
3. **Chuẩn HeroUI v3 & Tailwind CSS v4**:
   - **Tuyệt đối KHÔNG bọc `<HeroUIProvider>`** ở bất kỳ đâu. HeroUI v3 hoạt động độc lập không cần Context Provider.
   - Luôn sử dụng mô hình Compound Components cho Card và Form:
     ```tsx
     <Card className="p-6">
       <Card.Header>
         <Card.Title>Tiêu đề</Card.Title>
         <Card.Description>Mô tả chi tiết</Card.Description>
       </Card.Header>
       <Card.Content>...</Card.Content>
       <Card.Footer>...</Card.Footer>
     </Card>
     ```
   - Trong `web/src/index.css`: `@import "tailwindcss";` phải đứng trước `@import "@heroui/styles";`.
4. **Chuẩn hóa Gọi API & Quản lý Token**:
   - Không được dùng `fetch` trần hoặc tạo instance `axios` tùy tiện. Mọi request phải thông qua `axiosClient` (`web/src/api/axiosClient.ts`).
   - Token JWT được `axiosClient` tự động lấy từ `useAuthStore` qua header `Authorization: Bearer <token>`.
   - Mọi response thành công đều đã được interceptor bóc tách dữ liệu về trực tiếp `response.data.data`.
5. **Ràng buộc Regex & Validation (Zod Schemas)**:
   - Các Form dữ liệu bắt buộc validate bằng Zod schema trong `web/src/utils/validators.ts`, đồng bộ chính xác với Mục 3 của `AGENTS.md`:
     * Số điện thoại: `/^(03|05|07|08|09)\d{8}$|^\+84\d{9}$/`
     * CCCD: `/^\d{12}$/`
     * Số tài khoản ngân hàng: `/^\d{6,20}$/`
     * Mã người dùng: `/^ND\d{8}\d{4}$/`
     * Mã phòng trọ: `/^PT\d{12}$/` (sinh mới `PTddMMyyyyXXXX`)
     * Mã phiếu đặt lịch: `/^DL\d{8}\d{3,4}$/` (sinh mới 4 số cuối `^DL\d{8}\d{4}$`)
     * Mã giao dịch: `/^GD\d{8}\d{3,4}$/` (sinh mới 4 số cuối `^GD\d{8}\d{4}$`)
     * Mã yêu cầu chủ trọ: `/^YC\d{8}\d{4,6}$/` (sinh mới `YCddMMyyyyXXXX`)
6. **Nhắc lại Quy tắc Bất Khả Xâm Phạm về Doanh thu Sàn (Platform Revenue)**:
   - Doanh thu Sàn hiển thị trên Web (Admin Dashboard, Báo cáo) **BẮT BUỘC ĐƯỢC TÍNH BẰNG TỔNG `phiThu` CỦA CÁC PHIẾU ĐẶT LỊCH CÓ TRẠNG THÁI `HOAN_THANH`**.
   - Tuyệt đối **KHÔNG** lấy tổng số tiền trong bảng `GiaoDich` làm doanh thu sàn. Bảng `GiaoDich` chỉ là sổ cái dòng tiền đối soát.

### 6.4. Chuẩn hóa Gọi API & Quản lý State Client/Server:
- **Server State**: Sử dụng `@tanstack/react-query` (`useQuery`, `useMutation`) cho mọi dữ liệu tải từ server để tự động caching và refetching khi dữ liệu thay đổi.
- **Client State**: Sử dụng `zustand` cho trạng thái giao diện toàn cục (Auth, Filters, Notifications).

### 6.5. Quy trình Phối hợp Nhánh Git (Git Collaboration Protocol):
- Branch chính: `main` (Production-ready, chỉ merge khi chạy qua `npm --prefix web run build` và `mvnw test-compile` thành công 100% không cảnh báo).
- Branch tích hợp: `develop`.
- Mỗi thành viên làm việc độc lập trên nhánh riêng:
  * Thành viên 1: `feature/member-1-admin-auth`
  * Thành viên 2: `feature/member-2-room-search`
  * Thành viên 3: `feature/member-3-booking-deposit`
  * Thành viên 4: `feature/member-4-landlord-portal`
- Khi chỉnh sửa file chung (`web/src/routes/index.tsx` hoặc `web/src/constants/navigation.ts`), các thành viên chỉ uncomment hoặc thêm mới component trong phạm vi route/menu thuộc sở hữu của mình, tránh sửa chéo vào vùng code của thành viên khác.

---

## 7. QUY TRÌNH THAO TÁC CỦA AGENT (AGENT WORKFLOW PROTOCOL)

1. **Đọc kỹ luật**: Mở `AGENTS.md`, tra cứu đúng Entity, Regex và Luồng nghiệp vụ liên quan.
2. **Trình bày phương án**: Lên danh sách file dự kiến tác động và mã nguồn mẫu.
3. **Chờ duyệt**: **KHÔNG ĐƯỢC CHẠY TOOL VIẾT/SỬA FILE KHI CHƯA ĐƯỢC DUYỆT.**
4. **Thực thi**: Chỉ chạy tool tạo file hoặc sửa code sau khi Tech Lead phản hồi đồng ý.
