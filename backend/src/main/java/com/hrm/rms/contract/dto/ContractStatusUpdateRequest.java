package com.hrm.rms.contract.dto;

import com.hrm.rms.contract.ContractStatus;
import jakarta.validation.constraints.NotNull;

public record ContractStatusUpdateRequest(
		@NotNull(message = "status는 필수입니다.") ContractStatus status
) {
}
