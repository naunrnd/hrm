package com.hrm.rms.user.dto;

import com.hrm.rms.user.UserStatus;
import jakarta.validation.constraints.NotNull;

public record UserStatusUpdateRequest(
		@NotNull(message = "status는 필수입니다.") UserStatus status
) {
}
