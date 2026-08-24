package com.hrm.rms.user.dto;

import com.hrm.rms.user.Role;
import jakarta.validation.constraints.NotNull;

public record UserRoleUpdateRequest(
		@NotNull(message = "role은 필수입니다.") Role role
) {
}
