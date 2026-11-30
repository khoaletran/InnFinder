package com.innfinder.backend.security;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import static org.junit.jupiter.api.Assertions.*;
class JwtTokenProviderTest {
    @Test void rejectsMissingAndWeakKeys() {
        var provider = new JwtTokenProvider();
        for (String key : new String[]{"", "c2hvcnQ=", "invalid-base64!"}) {
            ReflectionTestUtils.setField(provider, "jwtSecret", key);
            assertThrows(IllegalStateException.class, provider::validateSigningKey);
        }
    }
    @Test void acceptsExplicitKeyAndValidatesItsToken() {
        var provider = new JwtTokenProvider();
        ReflectionTestUtils.setField(provider, "jwtSecret", "dGVzdC1vbmx5LWlubmZpbmRlci1qd3Qta2V5LTMyLWJ5dGVzLW1pbmltdW0=");
        ReflectionTestUtils.setField(provider, "jwtExpirationDate", 60000L);
        provider.validateSigningKey();
        String token = provider.generateToken("tenant", "KHACH_HANG");
        assertTrue(provider.validateToken(token));
        assertEquals("tenant", provider.getUsernameFromJwt(token));
    }
}
