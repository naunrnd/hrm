package com.hrm.rms.project.dto;

import com.hrm.rms.project.ProjectStatus;
import jakarta.validation.constraints.NotNull;

public record ProjectStatusUpdateRequest(
		@NotNull(message = "status는 필수입니다.") ProjectStatus status
) {
}
