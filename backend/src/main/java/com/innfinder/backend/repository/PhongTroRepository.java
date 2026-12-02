/*
 * @ (#) PhongTroRepository.java    1.0     11/5/2026
 *
 *Copyright (c) 2026 IUH. All rights reserved
 */
package com.innfinder.backend.repository;


/*
 * @description:
 * @author: Nha Tran Quoc
 * @version: 1.0
 * @created: 11/5/2026 10:05 PM
 */
import com.innfinder.backend.entity.PhongTro;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import com.innfinder.backend.entity.enums.TrangThaiPhongTro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
@Repository
public interface PhongTroRepository extends JpaRepository<PhongTro, String>, JpaSpecificationExecutor<PhongTro> {
    @EntityGraph(attributePaths = {"hinhAnh"})
    @Query("SELECT p FROM PhongTro p WHERE p.trangThai = com.innfinder.backend.entity.enums.TrangThaiPhongTro.DA_DUYET AND p.tamAn = false AND (p.chuPhongTro.tamAnDen IS NULL OR p.chuPhongTro.tamAnDen <= CURRENT_TIMESTAMP) ORDER BY p.maPhongTro")
    List<PhongTro> findPublicRoomsForAreaStats();

    boolean existsByLoaiPhong_MaLpt(String maLpt);

    boolean existsByDsTienIch_MaTienIch(String maTienIch);

    @Override
    @EntityGraph(attributePaths = {"loaiPhong", "chuPhongTro"})
    Page<PhongTro> findAll(Specification<PhongTro> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"loaiPhong", "chuPhongTro", "chuPhongTro.nguoiDung"})
    List<PhongTro> findAll(Specification<PhongTro> spec);
//    @EntityGraph(attributePaths = {"hinhAnh", "loaiPhong", "dsTienIch", "chuPhongTro", "chuPhongTro.nguoiDung", "dsDanhGia"})
    @EntityGraph(attributePaths = {"loaiPhong", "chuPhongTro", "chuPhongTro.nguoiDung", "hinhAnh"})
    Optional<PhongTro> findByMaPhongTro(String maPhongTro);
    @EntityGraph(attributePaths = {"hinhAnh", "loaiPhong", "chuPhongTro", "chuPhongTro.nguoiDung"})
    List<PhongTro> findByChuPhongTro_MaChuTro(String maChuTro);

    @EntityGraph(attributePaths = {"loaiPhong", "chuPhongTro", "chuPhongTro.nguoiDung"})
    Page<PhongTro> findByChuPhongTro_MaChuTroOrderByThoiGianDangDesc(String maChuTro, Pageable pageable);

    @EntityGraph(attributePaths = {"loaiPhong", "chuPhongTro", "chuPhongTro.nguoiDung"})
    @Query(value = "SELECT r FROM NguoiDung u JOIN u.dsPhongYeuThich r WHERE u.maNguoiDung = :maNguoiDung ORDER BY r.thoiGianDang DESC",
           countQuery = "SELECT COUNT(r) FROM NguoiDung u JOIN u.dsPhongYeuThich r WHERE u.maNguoiDung = :maNguoiDung")
    Page<PhongTro> findFavoritedRoomsByUserId(@Param("maNguoiDung") String maNguoiDung, Pageable pageable);

    @EntityGraph(attributePaths = {"hinhAnh", "loaiPhong", "chuPhongTro", "chuPhongTro.nguoiDung"})
    List<PhongTro> findByTrangThai(TrangThaiPhongTro trangThai);

    @EntityGraph(attributePaths = {"hinhAnh", "loaiPhong", "chuPhongTro", "chuPhongTro.nguoiDung"})
    List<PhongTro> findByMaPhongTroIn(List<String> maPhongTroList);

    @EntityGraph(attributePaths = {"loaiPhong", "chuPhongTro", "chuPhongTro.nguoiDung"})
    Page<PhongTro> findAllByOrderByThoiGianDangDesc(Pageable pageable);

    @EntityGraph(attributePaths = {"loaiPhong", "chuPhongTro", "chuPhongTro.nguoiDung"})
    Page<PhongTro> findByTrangThaiOrderByThoiGianDangDesc(TrangThaiPhongTro trangThai, Pageable pageable);

    @Query("SELECT p.trangThai, COUNT(p) FROM PhongTro p GROUP BY p.trangThai")
    List<Object[]> countRoomsGroupByTrangThai();

    @Query("SELECT p.maPhongTro, lp.maLpt, lp.tenLoaiPhongTro, p.trangThai, p.tamAn, p.thoiGianDang " +
           "FROM PhongTro p LEFT JOIN p.loaiPhong lp")
    List<Object[]> findRoomStatsRows();

    long countByTrangThai(TrangThaiPhongTro trangThai);

    long countByChuPhongTro_MaChuTroAndTrangThaiIn(String maChuTro, List<TrangThaiPhongTro> trangThais);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM PhongTro p WHERE p.maPhongTro = :maPhongTro")
    Optional<PhongTro> findByIdForUpdate(@Param("maPhongTro") String maPhongTro);

    List<PhongTro> findTop20ByChuPhongTro_MaChuTroOrderByThoiGianDangDesc(String id);

    @EntityGraph(attributePaths = {"loaiPhong"})
    @Query("SELECT p FROM PhongTro p")
    List<PhongTro> findAllWithLoaiPhong();

    @Query("SELECT p.loaiPhong.maLpt, SUM(p.giaThue), COUNT(p) FROM PhongTro p "
            + "WHERE p.trangThai = com.innfinder.backend.entity.enums.TrangThaiPhongTro.DA_DUYET "
            + "AND p.tamAn = false AND p.loaiPhong IS NOT NULL AND p.giaThue IS NOT NULL "
            + "GROUP BY p.loaiPhong.maLpt")
    List<Object[]> sumAndCountPublicRentByRoomType();
    @Query("SELECT p.maPhongTro FROM PhongTro p WHERE p.trangThai = com.innfinder.backend.entity.enums.TrangThaiPhongTro.DA_DUYET AND p.tamAn = false AND p.giaThue > 0 AND (p.chuPhongTro.tamAnDen IS NULL OR p.chuPhongTro.tamAnDen <= CURRENT_TIMESTAMP) AND (p.chuPhongTro.nguoiDung.trangThaiKhoa IS NULL OR p.chuPhongTro.nguoiDung.trangThaiKhoa = false) ORDER BY p.thoiGianDang DESC, p.maPhongTro")
    List<String> findRecommendationIds(org.springframework.data.domain.Pageable page);

    @Query(value = "SELECT ma_phong_tro, COUNT(*) FROM phong_yeu_thich GROUP BY ma_phong_tro", nativeQuery = true)
    List<Object[]> countFavoritesByRoom();

    @Query(value = "SELECT ma_phong_tro, COUNT(*) FROM phong_yeu_thich WHERE ma_phong_tro IN (:roomIds) GROUP BY ma_phong_tro", nativeQuery = true)
    List<Object[]> countFavoritesByRoomIds(@Param("roomIds") List<String> roomIds);

    @Query(value = "SELECT ma_phong_tro FROM phong_tro WHERE ma_phong_tro LIKE CONCAT(:prefix, '%') AND CHAR_LENGTH(ma_phong_tro) = 14 ORDER BY ma_phong_tro DESC LIMIT 1", nativeQuery = true)
    String findMaxMaPhongTroByPrefix(@Param("prefix") String prefix);

    @EntityGraph(attributePaths = {"loaiPhong", "chuPhongTro", "chuPhongTro.nguoiDung"})
    @Query("SELECT p FROM PhongTro p JOIN p.chuPhongTro c JOIN c.nguoiDung u "
            + "WHERE p.maPhongTro LIKE CONCAT(:kw, '%') "
            + "OR c.maChuTro LIKE CONCAT(:kw, '%') "
            + "OR u.sdt = :kw "
            + "OR u.email = :kw "
            + "OR u.tenDangNhap = :kw "
            + "OR u.hoVaTen LIKE CONCAT(:kw, '%') "
            + "ORDER BY p.thoiGianDang DESC")
    List<PhongTro> adminSearchRoomsForReviews(@Param("kw") String kw, Pageable pageable);

    @EntityGraph(attributePaths = {"loaiPhong", "chuPhongTro", "chuPhongTro.nguoiDung"})
    @Query(
        value = """
            SELECT p FROM PhongTro p LEFT JOIN p.loaiPhong lp
            WHERE p.chuPhongTro.maChuTro = :maChuTro
              AND (:status IS NULL OR p.trangThai = :status)
              AND (:search IS NULL OR :search = ''
                   OR LOWER(p.maPhongTro) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.diaChi, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.moTa, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(lp.tenLoaiPhongTro, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY p.thoiGianDang DESC
            """,
        countQuery = """
            SELECT COUNT(p) FROM PhongTro p LEFT JOIN p.loaiPhong lp
            WHERE p.chuPhongTro.maChuTro = :maChuTro
              AND (:status IS NULL OR p.trangThai = :status)
              AND (:search IS NULL OR :search = ''
                   OR LOWER(p.maPhongTro) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.diaChi, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.moTa, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(lp.tenLoaiPhongTro, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """
    )
    Page<PhongTro> findLandlordRoomsFiltered(
            @Param("maChuTro") String maChuTro,
            @Param("status") TrangThaiPhongTro status,
            @Param("search") String search,
            Pageable pageable
    );
}
