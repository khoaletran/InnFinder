package com.innfinder.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.innfinder.backend.config.JacksonConfig;
import com.innfinder.backend.config.SecurityConfig;
import com.innfinder.backend.dto.auth.AuthResponse;
import com.innfinder.backend.dto.auth.LoginRequest;
import com.innfinder.backend.dto.auth.RegisterRequest;
import com.innfinder.backend.entity.enums.VaiTro;
import com.innfinder.backend.exception.AppException;
import com.innfinder.backend.exception.ErrorCode;
import com.innfinder.backend.exception.GlobalExceptionHandler;
import com.innfinder.backend.security.CustomUserDetailsService;
import com.innfinder.backend.security.JwtAuthenticationFilter;
import com.innfinder.backend.security.JwtTokenProvider;
import com.innfinder.backend.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({
        JacksonConfig.class,
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtTokenProvider.class,
        GlobalExceptionHandler.class
})
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void register_validPayload_returns200() throws Exception {
        RegisterRequest request = new RegisterRequest();
        request.setTenDangNhap("khachhang01");
        request.setHoVaTen("Nguyễn Văn A");
        request.setMatKhau("MatKhau123!");
        request.setEmail("khachhang01@example.com");
        request.setSdt("0901234567");

        when(authService.register(any(RegisterRequest.class))).thenReturn("ND301120260001");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").value("ND301120260001"));
    }

    @Test
    void register_invalidPhoneAndShortPassword_returns400() throws Exception {
        RegisterRequest request = new RegisterRequest();
        request.setTenDangNhap("ab");
        request.setMatKhau("123");
        request.setEmail("khong-hop-le");
        request.setSdt("012345");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void register_duplicateUsername_returns400WithVietnameseMessage() throws Exception {
        RegisterRequest request = new RegisterRequest();
        request.setTenDangNhap("khachhang01");
        request.setHoVaTen("Nguyễn Văn A");
        request.setMatKhau("MatKhau123!");
        request.setEmail("khachhang01@example.com");
        request.setSdt("0901234567");

        when(authService.register(any(RegisterRequest.class)))
                .thenThrow(new AppException(ErrorCode.USER_EXISTED));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(ErrorCode.USER_EXISTED.getMessage()));
    }

    @Test
    void login_validCredentials_returnsTokenAndRole() throws Exception {
        LoginRequest request = new LoginRequest();
        request.setTenDangNhap("khachhang01");
        request.setMatKhau("MatKhau123!");

        AuthResponse authResponse = AuthResponse.builder()
                .token("jwt-token-demo")
                .maNguoiDung("ND301120260001")
                .tenDangNhap("khachhang01")
                .vaiTro(VaiTro.KHACH_HANG)
                .chuTro(false)
                .build();

        when(authService.login(any(LoginRequest.class))).thenReturn(authResponse);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.token").value("jwt-token-demo"))
                .andExpect(jsonPath("$.data.vaiTro").value("KHACH_HANG"));
    }

    @Test
    void login_wrongCredentials_returns401() throws Exception {
        LoginRequest request = new LoginRequest();
        request.setTenDangNhap("khachhang01");
        request.setMatKhau("SaiMatKhau");

        when(authService.login(any(LoginRequest.class)))
                .thenThrow(new AppException(ErrorCode.UNAUTHENTICATED));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(ErrorCode.UNAUTHENTICATED.getMessage()));
    }
}
