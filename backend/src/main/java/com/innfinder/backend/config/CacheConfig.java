package com.innfinder.backend.config;

import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCache;
import org.springframework.cache.support.SimpleCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Duration;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

/**
 * Cấu hình In-Memory Cache cho hệ thống InnFinder
 * Tối ưu hóa API Thống kê & Ngân khố, phản hồi tức thì (<1ms) mà không tốn tài nguyên truy vấn CSDL
 */
@Configuration
@EnableCaching
public class CacheConfig {

    private static final long STATUS_COUNTS_TTL_NANOS = Duration.ofSeconds(45).toNanos();

    @Bean
    public CacheManager cacheManager() {
        SimpleCacheManager manager = new SimpleCacheManager();
        manager.setCaches(List.of(
                new ConcurrentMapCache("admin_statistics"),
                new TtlConcurrentMapCache("admin_status_counts", STATUS_COUNTS_TTL_NANOS)
        ));
        return manager;
    }

    /**
     * Cache in-memory có TTL cố định cho các bộ đếm trạng thái Admin (tránh GROUP BY lặp lại khi lật trang).
     */
    static final class TtlConcurrentMapCache implements Cache {
        private record CacheEntry(Object value, long expiresAtNanos) {
            boolean isExpired() {
                return System.nanoTime() > expiresAtNanos;
            }
        }

        private final String name;
        private final long ttlNanos;
        private final ConcurrentMap<Object, CacheEntry> store = new ConcurrentHashMap<>();

        TtlConcurrentMapCache(String name, long ttlNanos) {
            this.name = name;
            this.ttlNanos = ttlNanos;
        }

        @Override
        public String getName() {
            return name;
        }

        @Override
        public Object getNativeCache() {
            return store;
        }

        @Override
        public ValueWrapper get(Object key) {
            CacheEntry entry = store.get(key);
            if (entry == null) {
                return null;
            }
            if (entry.isExpired()) {
                store.remove(key, entry);
                return null;
            }
            Object val = entry.value();
            return () -> val;
        }

        @Override
        @SuppressWarnings("unchecked")
        public <T> T get(Object key, Class<T> type) {
            ValueWrapper wrapper = get(key);
            if (wrapper == null) {
                return null;
            }
            Object val = wrapper.get();
            if (type != null && val != null && !type.isInstance(val)) {
                throw new IllegalStateException("Cached value is not of required type [" + type.getName() + "]");
            }
            return (T) val;
        }

        @Override
        @SuppressWarnings("unchecked")
        public <T> T get(Object key, Callable<T> valueLoader) {
            ValueWrapper existing = get(key);
            if (existing != null) {
                return (T) existing.get();
            }
            try {
                T loaded = valueLoader.call();
                put(key, loaded);
                return loaded;
            } catch (Exception ex) {
                throw new ValueRetrievalException(key, valueLoader, ex);
            }
        }

        @Override
        public void put(Object key, Object value) {
            store.put(key, new CacheEntry(value, System.nanoTime() + ttlNanos));
        }

        @Override
        public void evict(Object key) {
            store.remove(key);
        }

        @Override
        public void clear() {
            store.clear();
        }
    }
}
