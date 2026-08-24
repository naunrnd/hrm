package com.hrm.rms.project.dto;

import jakarta.validation.constraints.NotBlank;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ProjectCreateRequest(
		@NotBlank(message = "title은 필수입니다.") String title,
		String description,
		LocalDate startDate,
		LocalDate endDate,
		BigDecimal budget,
		Integer requiredHeadcount,
		@NotBlank(message = "client_name은 필수입니다.") String clientName,
		String industryType,
		@NotBlank(message = "role은 필수입니다.") String role,
		String mainTask
) {
}
