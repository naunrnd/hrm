package com.hrm.rms.contract.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ContractCreateRequest(
		@NotNull(message = "project_id는 필수입니다.") Long projectId,
		@NotNull(message = "freelancer_id는 필수입니다.") Long freelancerId,
		@NotNull(message = "total_amount는 필수입니다.")
		@Positive(message = "total_amount는 0보다 커야 합니다.") BigDecimal totalAmount,
		LocalDate startDate,
		LocalDate endDate
) {
}
