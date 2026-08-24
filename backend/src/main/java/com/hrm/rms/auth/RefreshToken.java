package com.hrm.rms.auth;

import com.hrm.rms.common.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * refresh token 저장용 엔티티. 원본 토큰 값은 저장하지 않고 SHA-256 해시(tokenHash)만
 * 저장한다(RefreshTokenService 참고) - DB가 유출되어도 원본 토큰을 복원해 재사용할 수 없다.
 * 재발급(rotate) 시 기존 행은 폐기(revoke)하고 새 행을 추가하는 방식으로 재사용을 막는다.
 */
@Getter
@Entity
@Table(name = "refresh_tokens")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RefreshToken extends BaseTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private Long userId;

	@Column(nullable = false, unique = true, length = 64)
	private String tokenHash;

	@Column(nullable = false)
	private LocalDateTime expiresAt;

	private LocalDateTime revokedAt;

	public RefreshToken(Long userId, String tokenHash, LocalDateTime expiresAt) {
		this.userId = userId;
		this.tokenHash = tokenHash;
		this.expiresAt = expiresAt;
	}

	public boolean isUsable(LocalDateTime now) {
		return revokedAt == null && expiresAt.isAfter(now);
	}

	public void revoke() {
		this.revokedAt = LocalDateTime.now();
	}
}
