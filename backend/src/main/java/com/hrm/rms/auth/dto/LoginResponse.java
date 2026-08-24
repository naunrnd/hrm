package com.hrm.rms.auth.dto;

import com.hrm.rms.user.Role;

public record LoginResponse(
		String accessToken,
		String refreshToken,
		String tokenType,
		String email,
		Role role,
		long expiresInMillis
) {
	public static LoginResponse of(String accessToken, String refreshToken, String email, Role role,
			long expiresInMillis) {
		return new LoginResponse(accessToken, refreshToken, "Bearer", email, role, expiresInMillis);
	}
}
