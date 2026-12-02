package com.innfinder.backend.service;

import com.innfinder.backend.dto.room.RoomFilterRequest;
import com.innfinder.backend.dto.room.RoomSummaryResponse;
import com.innfinder.backend.entity.ChuTro;
import com.innfinder.backend.entity.LoaiPhongTro;
import com.innfinder.backend.entity.PhongTro;
import com.innfinder.backend.entity.enums.TrangThaiPhongTro;
import com.innfinder.backend.repository.ChuTroRepository;
import com.innfinder.backend.repository.LoaiPhongTroRepository;
import com.innfinder.backend.repository.PhongTroRepository;
import com.innfinder.backend.repository.TienIchRepository;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class RoomServiceBestValueTest {

    @SuppressWarnings("unchecked")
    @Test
    void getBestValueRoomsRanksValueForMoneyAboveRawCheapPrice() {
        var roomRepo = mock(PhongTroRepository.class);
        var service = new RoomService(
                roomRepo,
                mock(LoaiPhongTroRepository.class),
                mock(TienIchRepository.class),
                mock(ChuTroRepository.class),
                mock(CloudinaryService.class),
                mock(RoomAccessService.class));

        LoaiPhongTro studio = new LoaiPhongTro();
        studio.setMaLpt("LPT01");
        studio.setTenLoaiPhongTro("Studio");

        LoaiPhongTro mini = new LoaiPhongTro();
        mini.setMaLpt("LPT02");
        mini.setTenLoaiPhongTro("Phòng nhỏ");

        ChuTro repHigh = new ChuTro();
        repHigh.setDiemUyTin(95);

        ChuTro repLow = new ChuTro();
        repLow.setDiemUyTin(72);

        PhongTro goodValue = PhongTro.builder()
                .maPhongTro("PT251126120001")
                .giaThue(2_500_000L)
                .dienTich(25)
                .soNguoi(2)
                .trangThai(TrangThaiPhongTro.DA_DUYET)
                .thoiGianDang(LocalDateTime.now())
                .loaiPhong(studio)
                .chuPhongTro(repHigh)
                .build();

        PhongTro cheapCramped = PhongTro.builder()
                .maPhongTro("PT251126120002")
                .giaThue(1_800_000L)
                .dienTich(8)
                .soNguoi(1)
                .trangThai(TrangThaiPhongTro.DA_DUYET)
                .thoiGianDang(LocalDateTime.now())
                .loaiPhong(mini)
                .chuPhongTro(repLow)
                .build();

        when(roomRepo.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(cheapCramped, goodValue)));
        when(roomRepo.sumAndCountPublicRentByRoomType())
                .thenReturn(List.of(
                        new Object[]{"LPT01", 4_000_000L, 1L},
                        new Object[]{"LPT02", 1_800_000L, 1L}));

        List<RoomSummaryResponse> ranked = service.getBestValueRooms(10);
        assertEquals(2, ranked.size());
        assertEquals("PT251126120001", ranked.getFirst().getMaPhongTro());
    }

    @SuppressWarnings("unchecked")
    @Test
    void newestSearchUsesReputationAndIdAsStableTieBreakers() {
        var roomRepo = mock(PhongTroRepository.class);
        var service = new RoomService(
                roomRepo,
                mock(LoaiPhongTroRepository.class),
                mock(TienIchRepository.class),
                mock(ChuTroRepository.class),
                mock(CloudinaryService.class),
                mock(RoomAccessService.class));

        when(roomRepo.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(Page.empty());

        RoomFilterRequest filter = new RoomFilterRequest();
        filter.setSortBy("thoiGianDang");
        filter.setSortDirection("DESC");
        service.searchRooms(filter);

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(roomRepo).findAll(any(Specification.class), pageableCaptor.capture());

        Sort sort = pageableCaptor.getValue().getSort();
        assertEquals(Sort.Direction.DESC, sort.getOrderFor("thoiGianDang").getDirection());
        assertEquals(Sort.Direction.DESC, sort.getOrderFor("chuPhongTro.diemUyTin").getDirection());
        assertEquals(Sort.Direction.ASC, sort.getOrderFor("maPhongTro").getDirection());
    }
}
