/*
 * @ (#) HinhAnhRepository.java    1.0     11/5/2026
 *
 *Copyright (c) 2026 IUH. All rights reserved
 */
package com.innfinder.backend.repository;


/*
 * @description:
 * @author: Nha Tran Quoc
 * @version: 1.0
 * @created: 11/5/2026 10:03 PM
 */
import com.innfinder.backend.entity.HinhAnh;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
@Repository
public interface HinhAnhRepository extends JpaRepository<HinhAnh, String> {
    List<HinhAnh> findByPhongTro_MaPhongTroOrderByThuTuAnhAsc(String maPhongTro);
    List<HinhAnh> findByPhongTro_MaPhongTroInOrderByThuTuAnhAsc(List<String> maPhongTros);

    default Map<String, String> findCoverImagesByRoomIds(List<String> roomIds) {
        Map<String, String> coverMap = new LinkedHashMap<>();
        if (roomIds == null || roomIds.isEmpty()) {
            return coverMap;
        }
        List<HinhAnh> images = findByPhongTro_MaPhongTroInOrderByThuTuAnhAsc(roomIds);
        for (HinhAnh img : images) {
            if (img.getPhongTro() == null || img.getPhongTro().getMaPhongTro() == null) continue;
            String roomId = img.getPhongTro().getMaPhongTro();
            if (Boolean.TRUE.equals(img.getLaDaiDien())) {
                coverMap.put(roomId, img.getUrl());
            } else {
                coverMap.putIfAbsent(roomId, img.getUrl());
            }
        }
        return coverMap;
    }
}