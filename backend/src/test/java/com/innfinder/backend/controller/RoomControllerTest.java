package com.innfinder.backend.controller;

import com.innfinder.backend.config.JacksonConfig;
import com.innfinder.backend.config.SecurityConfig;
import com.innfinder.backend.dto.room.RoomDetailResponse;
import com.innfinder.backend.dto.room.RoomFilterRequest;
import com.innfinder.backend.dto.room.RoomSummaryResponse;
import com.innfinder.backend.entity.enums.TrangThaiPhongTro;
import com.innfinder.backend.exception.AppException;
import com.innfinder.backend.exception.ErrorCode;
import com.innfinder.backend.exception.GlobalExceptionHandler;
import com.innfinder.backend.security.CustomUserDetailsService;
import com.innfinder.backend.security.JwtAuthenticationFilter;
import com.innfinder.backend.security.JwtTokenProvider;
import com.innfinder.backend.service.ChatService;
import com.innfinder.backend.service.RoomService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(RoomController.class)
@Import({
        JacksonConfig.class,
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtTokenProvider.class,
        GlobalExceptionHandler.class
})
class RoomControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private RoomService roomService;

    @MockitoBean
    private ChatService chatService;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void searchRooms_publicEndpoint_returnsPagedRooms() throws Exception {
        RoomSummaryResponse room = RoomSummaryResponse.builder()
                .maPhongTro("PT301120260001")
                .diaChi("12 Nguyễn Văn Bảo, Gò Vấp")
                .giaThue(3_200_000L)
                .dienTich(25)
                .trangThai(TrangThaiPhongTro.DA_DUYET)
                .build();

        when(roomService.searchRooms(any(RoomFilterRequest.class)))
                .thenReturn(new PageImpl<>(List.of(room), PageRequest.of(0, 12), 1));

        mockMvc.perform(get("/api/rooms")
                        .param("page", "0")
                        .param("size", "12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].maPhongTro").value("PT301120260001"));
    }

    @Test
    void getRoomDetail_existingRoom_returns200() throws Exception {
        RoomDetailResponse detail = RoomDetailResponse.builder()
                .maPhongTro("PT301120260001")
                .diaChi("12 Nguyễn Văn Bảo, Gò Vấp")
                .giaThue(3_200_000L)
                .dienTich(25)
                .trangThai(TrangThaiPhongTro.DA_DUYET)
                .build();

        when(roomService.getRoomDetail("PT301120260001")).thenReturn(detail);

        mockMvc.perform(get("/api/rooms/PT301120260001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.maPhongTro").value("PT301120260001"));
    }

    @Test
    void getRoomDetail_missingRoom_returns404() throws Exception {
        when(roomService.getRoomDetail("PT999999999999"))
                .thenThrow(new AppException(ErrorCode.ROOM_NOT_FOUND));

        mockMvc.perform(get("/api/rooms/PT999999999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(ErrorCode.ROOM_NOT_FOUND.getMessage()));
    }
}
