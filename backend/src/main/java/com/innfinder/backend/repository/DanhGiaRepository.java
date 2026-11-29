package com.innfinder.backend.repository;

import com.innfinder.backend.entity.DanhGia;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DanhGiaRepository extends JpaRepository<DanhGia, String> {
    @EntityGraph(attributePaths = {"nguoiDung", "phongTro"})
    List<DanhGia> findByPhongTro_MaPhongTroOrderByNgayDanhGiaDesc(String maPhongTro);
    @EntityGraph(attributePaths = {"nguoiDung", "phongTro"})
    Page<DanhGia> findByPhongTro_MaPhongTroOrderByNgayDanhGiaDesc(String maPhongTro, Pageable pageable);
    Optional<DanhGia> findByPhongTro_MaPhongTroAndNguoiDung_MaNguoiDung(String maPhongTro, String maNguoiDung);
    List<DanhGia> findByPhongTro_ChuPhongTro_MaChuTroOrderByNgayDanhGiaDesc(String maChuTro);
    @EntityGraph(attributePaths = {"nguoiDung", "phongTro"})
    Page<DanhGia> findByPhongTro_ChuPhongTro_MaChuTroOrderByNgayDanhGiaDesc(String maChuTro, Pageable pageable);
    List<DanhGia> findTop20ByPhongTro_ChuPhongTro_MaChuTroOrderByNgayDanhGiaDesc(String id);

    @EntityGraph(attributePaths = {"nguoiDung", "phongTro"})
    Page<DanhGia> findAllByOrderByNgayDanhGiaDesc(Pageable pageable);

    @EntityGraph(attributePaths = {"nguoiDung", "phongTro"})
    Page<DanhGia> findByDiemOrderByNgayDanhGiaDesc(Integer diem, Pageable pageable);

    @Query("SELECT d.diem, COUNT(d) FROM DanhGia d GROUP BY d.diem")
    List<Object[]> countReviewsGroupByDiem();

    @Query("SELECT d.phongTro.maPhongTro, COUNT(d), AVG(d.diem) FROM DanhGia d WHERE d.phongTro.maPhongTro IN :roomIds GROUP BY d.phongTro.maPhongTro")
    List<Object[]> countAndAvgByPhongTroIds(@Param("roomIds") List<String> roomIds);
}
