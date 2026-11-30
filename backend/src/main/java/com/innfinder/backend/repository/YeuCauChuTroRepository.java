package com.innfinder.backend.repository;

import com.innfinder.backend.entity.YeuCauChuTro;
import com.innfinder.backend.entity.enums.TrangThaiYeuCauChuTro;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface YeuCauChuTroRepository extends JpaRepository<YeuCauChuTro, String> {

    @EntityGraph(attributePaths = {"nguoiDung"})
    List<YeuCauChuTro> findAllByOrderByNgayGuiDesc();

    @EntityGraph(attributePaths = {"nguoiDung"})
    Page<YeuCauChuTro> findAllByOrderByNgayGuiDesc(Pageable pageable);

    @EntityGraph(attributePaths = {"nguoiDung"})
    List<YeuCauChuTro> findByTrangThaiOrderByNgayGuiDesc(TrangThaiYeuCauChuTro trangThai);

    @EntityGraph(attributePaths = {"nguoiDung"})
    Page<YeuCauChuTro> findByTrangThaiOrderByNgayGuiAsc(TrangThaiYeuCauChuTro trangThai, Pageable pageable);

    @EntityGraph(attributePaths = {"nguoiDung"})
    Page<YeuCauChuTro> findByTrangThaiOrderByNgayGuiDesc(TrangThaiYeuCauChuTro trangThai, Pageable pageable);

    @EntityGraph(attributePaths = {"nguoiDung"})
    Optional<YeuCauChuTro> findTopByNguoiDung_MaNguoiDungOrderByNgayGuiDesc(String maNguoiDung);

    @Override
    @EntityGraph(attributePaths = {"nguoiDung"})
    Optional<YeuCauChuTro> findById(String id);

    boolean existsByNguoiDung_MaNguoiDungAndTrangThai(String maNguoiDung, TrangThaiYeuCauChuTro trangThai);

    long countByTrangThai(TrangThaiYeuCauChuTro trangThai);

    @Query(value = "SELECT ma_yeu_cau FROM yeu_cau_chu_tro WHERE ma_yeu_cau LIKE CONCAT(:prefix, '%') AND CHAR_LENGTH(ma_yeu_cau) = 14 ORDER BY ma_yeu_cau DESC LIMIT 1", nativeQuery = true)
    String findMaxMaYeuCauByPrefix(@Param("prefix") String prefix);
}
