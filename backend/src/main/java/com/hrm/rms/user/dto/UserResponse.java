package com.hrm.rms.user.dto;

import com.hrm.rms.user.Role;
import com.hrm.rms.user.User;
import com.hrm.rms.user.UserStatus;
import java.time.LocalDateTime;

public record UserResponse(
		Long id,
		String email,
		Role role,
		String name,
		UserStatus status,
		LocalDateTime createdAt
) {
	public static UserResponse from(User user) {
		return new UserResponse(user.getId(), user.getEmail(), user.getRole(), user.getName(),
				user.getStatus(), user.getCreatedAt());
	}
}
