package com.innfinder.backend.repository;

import com.innfinder.backend.entity.PhieuKhieuNai;
import com.innfinder.backend.entity.enums.TrangThaiKhieuNai;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PhieuKhieuNaiRepository extends JpaRepository<PhieuKhieuNai, String> {
    @EntityGraph(attributePaths = {"nguoiGui", "doiTuongKhieuNai", "nguoiDuyet"})
    List<PhieuKhieuNai> findAllByOrderByNgayGuiDesc();

    @EntityGraph(attributePaths = {"nguoiGui", "doiTuongKhieuNai", "nguoiDuyet"})
    @Query(value = "SELECT p FROM PhieuKhieuNai p WHERE (:trangThai IS NULL OR p.trangThai = :trangThai) " +
           "ORDER BY CASE WHEN p.trangThai = com.innfinder.backend.entity.enums.TrangThaiKhieuNai.CHO_DUYET THEN 0 " +
           "WHEN p.trangThai = com.innfinder.backend.entity.enums.TrangThaiKhieuNai.DANG_XU_LY THEN 1 ELSE 2 END ASC, " +
           "p.mucDoUuTien DESC, p.ngayGui DESC",
           countQuery = "SELECT COUNT(p) FROM PhieuKhieuNai p WHERE (:trangThai IS NULL OR p.trangThai = :trangThai)")
    Page<PhieuKhieuNai> findAdminPriorityPaged(@Param("trangThai") TrangThaiKhieuNai trangThai, Pageable pageable);

    List<PhieuKhieuNai> findByTrangThai(TrangThaiKhieuNai trangThai);

    long countByTrangThai(TrangThaiKhieuNai trangThai);

    @EntityGraph(attributePaths = {"nguoiGui", "doiTuongKhieuNai", "nguoiDuyet"})
    List<PhieuKhieuNai> findByDoiTuongKhieuNai_MaNguoiDungOrderByNgayGuiDesc(String maNguoiDung);

    @EntityGraph(attributePaths = {"nguoiGui", "doiTuongKhieuNai", "nguoiDuyet"})
    org.springframework.data.domain.Slice<PhieuKhieuNai> findByDoiTuongKhieuNai_MaNguoiDungOrderByNgayGuiDesc(String maNguoiDung, Pageable pageable);

    @EntityGraph(attributePaths = {"nguoiGui", "doiTuongKhieuNai", "nguoiDuyet"})
    List<PhieuKhieuNai> findByNguoiGui_MaNguoiDungOrderByNgayGuiDesc(String maNguoiDung);

    @EntityGraph(attributePaths = {"nguoiGui", "doiTuongKhieuNai", "nguoiDuyet"})
    org.springframework.data.domain.Slice<PhieuKhieuNai> findByNguoiGui_MaNguoiDungOrderByNgayGuiDesc(String maNguoiDung, Pageable pageable);
    List<PhieuKhieuNai> findTop20ByDoiTuongKhieuNai_MaNguoiDungOrderByNgayGuiDesc(String id);

}
