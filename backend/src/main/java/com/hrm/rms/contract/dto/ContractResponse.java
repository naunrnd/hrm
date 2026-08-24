package com.hrm.rms.contract.dto;

import com.hrm.rms.contract.Contract;
import com.hrm.rms.contract.ContractStatus;
import com.hrm.rms.contract.SettlementStatus;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ContractResponse(
		Long id,
		Long projectId,
		String projectTitle,
		Long freelancerId,
		String freelancerName,
		BigDecimal totalAmount,
		LocalDate startDate,
		LocalDate endDate,
		ContractStatus status,
		SettlementStatus settlementStatus
) {
	// contracts는 projects/freelancers와 물리적 FK로 연관관계를 맺지 않으므로,
	// 표시에 필요한 프로젝트명/프리랜서명은 호출부에서 조회해 전달한다.
	public static ContractResponse from(Contract contract, String projectTitle, String freelancerName) {
		return new ContractResponse(
				contract.getId(),
				contract.getProjectId(),
				projectTitle,
				contract.getFreelancerId(),
				freelancerName,
				contract.getTotalAmount(),
				contract.getStartDate(),
				contract.getEndDate(),
				contract.getStatus(),
				contract.getSettlementStatus()
		);
	}
}
