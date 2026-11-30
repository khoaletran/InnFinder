package com.innfinder.backend.controller;

import com.innfinder.backend.config.JacksonConfig;
import com.innfinder.backend.config.SecurityConfig;
import com.innfinder.backend.config.TestDepositAccess;
import com.innfinder.backend.dto.appointment.AppointmentCreateRequest;
import com.innfinder.backend.dto.appointment.AppointmentResponse;
import com.innfinder.backend.entity.enums.TrangThaiDatLich;
import com.innfinder.backend.exception.AppException;
import com.innfinder.backend.exception.ErrorCode;
import com.innfinder.backend.exception.GlobalExceptionHandler;
import com.innfinder.backend.security.CustomUserDetailsService;
import com.innfinder.backend.security.JwtAuthenticationFilter;
import com.innfinder.backend.security.JwtTokenProvider;
import com.innfinder.backend.service.AppointmentService;
import com.innfinder.backend.service.BankingWebhookService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AppointmentController.class)
@Import({
        JacksonConfig.class,
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtTokenProvider.class,
        GlobalExceptionHandler.class
})
class AppointmentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @MockitoBean
    private AppointmentService appointmentService;

    @MockitoBean
    private BankingWebhookService bankingWebhookService;

    @MockitoBean
    private TestDepositAccess testDepositAccess;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    private String mockCustomerJwt(String username) {
        when(customUserDetailsService.loadUserByUsername(username))
                .thenReturn(new User(username, "encoded", true, true, true, true,
                        List.of(new SimpleGrantedAuthority("ROLE_KHACH_HANG"))));
        return jwtTokenProvider.generateToken(username, "KHACH_HANG");
    }

    @Test
    void getMyAppointments_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/appointments/my-appointments"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void createAppointment_validRequest_returns200() throws Exception {
        String token = mockCustomerJwt("khach01");
        String futureTime = LocalDateTime.now().plusDays(1)
                .withHour(10).withMinute(0).withSecond(0).withNano(0)
                .format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss"));

        AppointmentResponse response = AppointmentResponse.builder()
                .maDatLich("DL202611300001")
                .maPhongTro("PT301120260001")
                .trangThai(TrangThaiDatLich.CHO_XAC_NHAN)
                .coc(200_000L)
                .phiThu(20_000L)
                .build();

        when(appointmentService.taoDatLich(eq("khach01"), any(AppointmentCreateRequest.class)))
                .thenReturn(response);

        String body = """
                {
                  "maPhongTro": "PT301120260001",
                  "ngayHen": "%s",
                  "ghiChu": "Hẹn xem buổi sáng"
                }
                """.formatted(futureTime);

        mockMvc.perform(post("/api/appointments")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.maDatLich").value("DL202611300001"));
    }

    @Test
    void createAppointment_missingRoomIdAndPastDate_returns400() throws Exception {
        String token = mockCustomerJwt("khach01");
        String pastTime = LocalDateTime.now().minusDays(1)
                .format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss"));

        String body = """
                {
                  "maPhongTro": "",
                  "ngayHen": "%s"
                }
                """.formatted(pastTime);

        mockMvc.perform(post("/api/appointments")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void createAppointment_slotConflict_returns400WithErrorMessage() throws Exception {
        String token = mockCustomerJwt("khach01");
        String futureTime = LocalDateTime.now().plusDays(1)
                .withHour(14).withMinute(0).withSecond(0).withNano(0)
                .format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss"));

        when(appointmentService.taoDatLich(eq("khach01"), any(AppointmentCreateRequest.class)))
                .thenThrow(new AppException(ErrorCode.APPOINTMENT_SLOT_CONFLICT));

        String body = """
                {
                  "maPhongTro": "PT301120260001",
                  "ngayHen": "%s"
                }
                """.formatted(futureTime);

        mockMvc.perform(post("/api/appointments")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(ErrorCode.APPOINTMENT_SLOT_CONFLICT.getMessage()));
    }

    @Test
    void getDepositStatus_missingAppointment_returns404() throws Exception {
        when(appointmentService.kiemTraTrangThaiCoc("DL999999999999"))
                .thenThrow(new AppException(ErrorCode.APPOINTMENT_NOT_FOUND));

        mockMvc.perform(get("/api/appointments/DL999999999999/deposit-status")
                        .header("Authorization", "Bearer " + mockCustomerJwt("khach01")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(ErrorCode.APPOINTMENT_NOT_FOUND.getMessage()));
    }
    @Test
    void depositStatus_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/appointments/DL202611300001/deposit-status"))
                .andExpect(status().isUnauthorized());
        org.mockito.Mockito.verifyNoInteractions(appointmentService);
    }
}
