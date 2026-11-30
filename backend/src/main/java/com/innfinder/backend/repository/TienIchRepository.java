/*
 * @ (#) TienIchRepository.java    1.0     11/4/2026
 *
 *Copyright (c) 2026 IUH. All rights reserved
 */
package com.innfinder.backend.repository;


import com.innfinder.backend.entity.TienIch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

/*
 * @description:
 * @author: Nha Tran Quoc
 * @version: 1.0
 * @created: 11/4/2026 7:13 PM
 */
@Repository
public interface TienIchRepository extends JpaRepository<TienIch, String> {
    boolean existsByTenTienIchIgnoreCase(String tenTienIch);

    @Query("SELECT MAX(t.maTienIch) FROM TienIch t WHERE t.maTienIch LIKE 'TI%'")
    String findMaxMaTienIch();
}
