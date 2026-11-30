# InnFinder – Hệ thống Tìm kiếm, Đặt lịch Xem phòng Trọ & Quản lý Cọc Giữ chân

Đồ án môn học **Lập trình WWW (Java)** – **Nhóm 2 (DHKTPM19A)**

| STT | MSSV | Họ và tên | Vai trò chính |
| :---: | :--- | :--- | :--- |
| 1 | `23701071` | Trần Lê Khoa | Tech Lead / Core, Kiến trúc & CSDL (V1–V18), Spring Security/JWT, Admin Console, Uy tín Chủ trọ, Tour 360°, Ở ghép & Chat realtime |
| 2 | `23636501` | Trần Quốc Nhã | Tìm kiếm & Lọc phòng đa tiêu chí, Cloudinary, Bản đồ Leaflet, Phòng yêu thích, Chatbot AI & đồng bộ Mobile |
| 3 | `23700901` | Đỗ Minh Quân | Luồng đặt lịch & Cọc giữ chân (Swimlane 2.3), Webhook SePay/Casso, Ví & Giao dịch, Đánh giá phòng, Unit Test |
| 4 | `23634741` | Nguyễn Hà Nhật Khanh | Cổng Chủ trọ (Web & Mobile), Admin/Complaint/Review ban đầu, AI Tracking & Gợi ý phòng |

---

## 1. Kiến trúc & Công nghệ

- **Backend API (`backend/`)**: Java 21, Spring Boot 4.1.2, Spring Data JPA, Spring Security (Stateless JWT via JJWT 0.12.6), Flyway Migration (`V1`–`V18`), MariaDB 11.2, Cloudinary SDK, SpringDoc OpenAPI / Swagger UI (2.8.5).
- **Web Frontend (`web/`)**: React 19, TypeScript 5.9, Vite 8, Tailwind CSS v4, HeroUI v3 (`@heroui/react`), React Router v7, TanStack React Query v5, Zustand v5, React Hook Form + Zod, Leaflet, Recharts.
- **Mobile App (`mobile/`)**: React Native 0.88, Expo SDK 58, Expo Router, HeroUI Native + Uniwind.
- **Cơ sở dữ liệu & Hạ tầng**: Docker Compose (`docker-compose.yml`) gồm **MariaDB 11.2** (port `3307`) và **phpMyAdmin** (port `8081`).

---

## 2. Cấu trúc thư mục

```text
InnFinder/
├── backend/                 # Spring Boot REST API + Flyway migrations (V1..V18) + Unit/Controller Tests
├── web/                     # Web SPA (Khách thuê, Chủ trọ, Admin Console)
├── mobile/                  # Ứng dụng di động Expo / React Native
├── docs/                    # Tài liệu đồng bộ, Postman collection, Nhật ký sử dụng AI
│   ├── InnFinder.postman_collection.json
│   └── Nhat_Ky_Su_Dung_AI.docx
├── docker-compose.yml       # MariaDB 11.2 (3307) & phpMyAdmin (8081)
├── .env.example             # Mẫu biến môi trường cho toàn hệ thống
└── AGENTS.md                # Đặc tả nghiệp vụ, 16 Entity, 7 Enum & quy chuẩn phát triển
```

---

## 3. Hướng dẫn cài đặt và chạy (Clone về là chạy được)

### Yêu cầu môi trường
- **Docker Desktop** (khuyến nghị để dựng MariaDB 11.2 nhanh nhất)
- **Java 21+** (hoặc JDK 21/23)
- **Node.js 20+** và `npm`

### Bước 1: Clone repository và cấu hình `.env`
```bash
git clone https://github.com/khoaletran/InnFinder.git
cd InnFinder
cp .env.example .env
```
Mở file `.env` và kiểm tra:
- Để chạy hoàn toàn bằng Docker MariaDB local (không phụ thuộc Cloud DB), đặt:
  ```env
  INNFINDER_DB_MODE=LOCAL
  ```
- *(Tùy chọn)* Điền `CLOUDINARY_*`, `GEMINI_API_KEY` nếu muốn test upload ảnh Cloudinary hoặc Chatbot/Embedding Gemini trực tiếp.

### Bước 2: Khởi động Cơ sở dữ liệu bằng Docker
```bash
docker compose up -d
```
- **MariaDB 11.2**: `localhost:3307` (`database: innfinder_db`, `user: innfinder_user`, `password: innfinder_password`).
- **phpMyAdmin**: [http://localhost:8081](http://localhost:8081)
- Khi Backend khởi động, **Flyway** sẽ tự động tạo toàn bộ bảng, index, view và dữ liệu danh mục từ `backend/src/main/resources/db/migration/V1__*.sql` đến `V18__*.sql`.

### Bước 3: Chạy Backend Spring Boot
Trên Linux/macOS:
```bash
cd backend
./mvnw spring-boot:run
```
Trên Windows PowerShell:
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```
Backend mặc định chạy tại: **[http://localhost:8080](http://localhost:8080)**

### Bước 4: Chạy Web Frontend
Mở terminal mới tại thư mục gốc:
```bash
cd web
npm install
npm run dev
```
Web Frontend mặc định chạy tại: **[http://localhost:5173](http://localhost:5173)**

### Bước 5: (Tùy chọn) Chạy Mobile App
```bash
cd mobile
npm install
npx expo start
```

---

## 4. Tài liệu API (Swagger / OpenAPI) & Postman

- **Swagger UI**: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
- **OpenAPI Spec JSON**: [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs)
- **Postman Collection**: Import file [docs/InnFinder.postman_collection.json](docs/InnFinder.postman_collection.json) vào Postman (đã cấu hình biến `baseUrl`, tự động lưu `customerToken`/`adminToken` sau khi đăng nhập và có script test cho cả case thành công lẫn mã lỗi `400`, `401`, `403`, `404`).

---

## 5. Chạy kiểm thử (Tests & Build)

### Kiểm thử Backend (Service, Repository, Config & Controller Tests)
```bash
cd backend
./mvnw test        # Windows: .\mvnw.cmd test
```

### Kiểm tra Build Web Frontend
```bash
cd web
npm run build      # Chạy tsc -b && vite build
```
