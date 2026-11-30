package com.innfinder.backend.controller;

import com.innfinder.backend.config.JacksonConfig;
import com.innfinder.backend.config.SecurityConfig;
import com.innfinder.backend.dto.request.CategoryUpdateRequest;
import com.innfinder.backend.dto.request.ComplaintRequestDTO;
import com.innfinder.backend.dto.request.RoomTypeCreateRequest;
import com.innfinder.backend.dto.response.ComplaintResponseDTO;
import com.innfinder.backend.dto.response.RoomResponseDTO;
import com.innfinder.backend.dto.room.AmenityResponse;
import com.innfinder.backend.dto.room.CategoryResponse;
import com.innfinder.backend.entity.enums.TrangThaiKhieuNai;
import com.innfinder.backend.entity.enums.TrangThaiPhongTro;
import com.innfinder.backend.exception.AppException;
import com.innfinder.backend.exception.ErrorCode;
import com.innfinder.backend.exception.GlobalExceptionHandler;
import com.innfinder.backend.security.CustomUserDetailsService;
import com.innfinder.backend.security.JwtAuthenticationFilter;
import com.innfinder.backend.security.JwtTokenProvider;
import com.innfinder.backend.service.AdminInsightService;
import com.innfinder.backend.service.AdminService;
import com.innfinder.backend.service.ComplaintService;
import com.innfinder.backend.service.ReputationService;
import com.innfinder.backend.service.RoommateService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {AdminController.class, ComplaintController.class})
@Import({
        JacksonConfig.class,
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtTokenProvider.class,
        GlobalExceptionHandler.class
})
class AdminAndComplaintControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @MockitoBean
    private AdminService adminService;

    @MockitoBean
    private AdminInsightService adminInsightService;

    @MockitoBean
    private ComplaintService complaintService;

    @MockitoBean
    private ReputationService reputationService;

    @MockitoBean
    private RoommateService roommateService;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    private String mockJwt(String username, String role, boolean unlocked) {
        when(customUserDetailsService.loadUserByUsername(username))
                .thenReturn(new User(username, "encoded", true, true, true, unlocked,
                        List.of(new SimpleGrantedAuthority("ROLE_" + role))));
        return jwtTokenProvider.generateToken(username, role);
    }

    @Test
    void adminPendingRooms_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/admin/rooms/pending"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void adminPendingRooms_withCustomerRole_returns403() throws Exception {
        String customerToken = mockJwt("khach01", "KHACH_HANG", true);

        mockMvc.perform(get("/api/admin/rooms/pending")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void adminApproveRoom_withAdminRole_returns200() throws Exception {
        String adminToken = mockJwt("admin01", "QUAN_TRI", true);
        RoomResponseDTO approved = RoomResponseDTO.builder()
                .maPhongTro("PT301120260001")
                .trangThai(TrangThaiPhongTro.DA_DUYET)
                .build();

        when(adminService.approveRoom("PT301120260001")).thenReturn(approved);

        mockMvc.perform(patch("/api/admin/rooms/PT301120260001/approve")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.trangThai").value("DA_DUYET"));
    }

    @Test
    void createComplaint_validPayload_returns201() throws Exception {
        String customerToken = mockJwt("khach01", "KHACH_HANG", true);
        ComplaintResponseDTO response = ComplaintResponseDTO.builder()
                .maKhieuNai("KN301120260001")
                .doiTuongKhieuNai("ND301120260002")
                .vanDe("Phòng đăng sai diện tích thực tế")
                .trangThai(TrangThaiKhieuNai.CHO_DUYET)
                .build();

        when(complaintService.createComplaint(any(ComplaintRequestDTO.class))).thenReturn(response);

        String body = """
                {
                  "doiTuongKhieuNai": "ND301120260002",
                  "vanDe": "Phòng đăng sai diện tích thực tế",
                  "mucDoUuTien": 2
                }
                """;

        mockMvc.perform(post("/api/complaints")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.maKhieuNai").value("KN301120260001"));
    }

    @Test
    void createComplaint_blankProblem_returns400() throws Exception {
        String customerToken = mockJwt("khach01", "KHACH_HANG", true);
        String body = """
                {
                  "doiTuongKhieuNai": "ND301120260002",
                  "vanDe": ""
                }
                """;

        mockMvc.perform(post("/api/complaints")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void createComplaint_selfComplaint_returns400() throws Exception {
        String customerToken = mockJwt("khach01", "KHACH_HANG", true);
        when(complaintService.createComplaint(any(ComplaintRequestDTO.class)))
                .thenThrow(new AppException(ErrorCode.CANNOT_COMPLAINT_SELF));

        String body = """
                {
                  "doiTuongKhieuNai": "khach01",
                  "vanDe": "Tự khiếu nại"
                }
                """;

        mockMvc.perform(post("/api/complaints")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(ErrorCode.CANNOT_COMPLAINT_SELF.getMessage()));
    }

    @Test
    void createComplaint_lockedAccount_returns403() throws Exception {
        String lockedToken = mockJwt("locked01", "KHACH_HANG", false);

        mockMvc.perform(post("/api/complaints")
                        .header("Authorization", "Bearer " + lockedToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"doiTuongKhieuNai\":\"ND02\",\"vanDe\":\"Test\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void adminCreateAndDeleteRoomType_returns201And200() throws Exception {
        String adminToken = mockJwt("admin01", "QUAN_TRI", true);
        CategoryResponse created = CategoryResponse.builder()
                .maLpt("LPT004")
                .tenLoaiPhongTro("Nhà nguyên căn")
                .soTienCoc(500_000)
                .phiThu(50_000)
                .build();

        when(adminService.createRoomType(any(RoomTypeCreateRequest.class))).thenReturn(created);
        doNothing().when(adminService).deleteRoomType("LPT004");

        mockMvc.perform(post("/api/admin/room-types")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ten\":\"Nhà nguyên căn\",\"soTienCoc\":500000,\"phiThu\":50000}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.maLpt").value("LPT004"));

        mockMvc.perform(delete("/api/admin/room-types/LPT004")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void adminDeleteAmenityInUse_returns400() throws Exception {
        String adminToken = mockJwt("admin01", "QUAN_TRI", true);
        AmenityResponse created = AmenityResponse.builder()
                .maTienIch("TI0007")
                .tenTienIch("Ban công")
                .build();

        when(adminService.createAmenity(any(CategoryUpdateRequest.class))).thenReturn(created);
        doThrow(new AppException(ErrorCode.AMENITY_IN_USE)).when(adminService).deleteAmenity("TI0001");

        mockMvc.perform(post("/api/admin/amenities")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ten\":\"Ban công\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.maTienIch").value("TI0007"));

        mockMvc.perform(delete("/api/admin/amenities/TI0001")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(ErrorCode.AMENITY_IN_USE.getMessage()));
    }
}
