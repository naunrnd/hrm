package com.hrm.rms.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * refresh token 발급/검증/폐기를 담당한다. JWT(JwtTokenProvider)와 달리 무상태 서명 토큰이
 * 아니라 DB(refresh_tokens)에 저장된 값으로 검증하는 방식이라 로그아웃/탈취 시 즉시 폐기가
 * 가능하다.
 */
@Service
@Transactional(readOnly = true)
public class RefreshTokenService {

	private final RefreshTokenRepository refreshTokenRepository;
	private final long expirationMillis;
	private final SecureRandom secureRandom = new SecureRandom();

	public RefreshTokenService(RefreshTokenRepository refreshTokenRepository,
			@Value("${jwt.refresh-expiration}") long expirationMillis) {
		this.refreshTokenRepository = refreshTokenRepository;
		this.expirationMillis = expirationMillis;
	}

	@Transactional
	public String issue(Long userId) {
		// 로그인/재발급 시점마다 이 사용자의 만료된 토큰을 함께 정리해
		// refresh_tokens 테이블이 무한정 쌓이지 않게 한다.
		refreshTokenRepository.deleteByUserIdAndExpiresAtBefore(userId, LocalDateTime.now());

		String rawToken = generateRawToken();
		LocalDateTime expiresAt = LocalDateTime.now().plus(java.time.Duration.ofMillis(expirationMillis));
		refreshTokenRepository.save(new RefreshToken(userId, hash(rawToken), expiresAt));
		return rawToken;
	}

	/**
	 * refresh token을 검증하고, 재사용(탈취 후 재전송)을 막기 위해 즉시 폐기한 뒤 소유자의
	 * userId를 반환한다. 호출자(AuthService)는 반환된 userId로 새 access token과
	 * 새 refresh token(issue)을 함께 발급해야 한다.
	 */
	@Transactional
	public Long rotate(String rawToken) {
		RefreshToken token = refreshTokenRepository.findByTokenHash(hash(rawToken))
				.orElseThrow(() -> new BadCredentialsException("유효하지 않은 refresh token입니다."));

		if (!token.isUsable(LocalDateTime.now())) {
			throw new BadCredentialsException("만료되었거나 이미 사용된 refresh token입니다.");
		}

		token.revoke();
		return token.getUserId();
	}

	@Transactional
	public void revoke(String rawToken) {
		refreshTokenRepository.findByTokenHash(hash(rawToken)).ifPresent(RefreshToken::revoke);
	}

	private String generateRawToken() {
		byte[] bytes = new byte[32];
		secureRandom.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

	private String hash(String rawToken) {
		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			byte[] hashed = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
			StringBuilder sb = new StringBuilder(hashed.length * 2);
			for (byte b : hashed) {
				sb.append(String.format("%02x", b));
			}
			return sb.toString();
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException("SHA-256 알고리즘을 사용할 수 없습니다.", e);
		}
	}
}
