package com.hrm.rms.contract;

import com.hrm.rms.common.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "contracts")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Contract extends BaseTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	// projects/freelancers와 물리적 FK 제약을 두지 않는 논리적 참조 키.
	@Column(name = "project_id", nullable = false)
	private Long projectId;

	@Column(name = "freelancer_id", nullable = false)
	private Long freelancerId;

	@Column(name = "total_amount", nullable = false, precision = 14, scale = 2)
	private BigDecimal totalAmount;

	@Column(name = "start_date")
	private LocalDate startDate;

	@Column(name = "end_date")
	private LocalDate endDate;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private ContractStatus status;

	@Enumerated(EnumType.STRING)
	@Column(name = "settlement_status", nullable = false, length = 20)
	private SettlementStatus settlementStatus;

	public Contract(Long projectId, Long freelancerId, BigDecimal totalAmount,
			LocalDate startDate, LocalDate endDate) {
		this(projectId, freelancerId, totalAmount, startDate, endDate, ContractStatus.PROPOSED);
	}

	public Contract(Long projectId, Long freelancerId, BigDecimal totalAmount,
			LocalDate startDate, LocalDate endDate, ContractStatus status) {
		this.projectId = projectId;
		this.freelancerId = freelancerId;
		this.totalAmount = totalAmount;
		this.startDate = startDate;
		this.endDate = endDate;
		this.status = status;
		this.settlementStatus = SettlementStatus.PENDING;
	}

	public void changeStatus(ContractStatus status) {
		this.status = status;
	}

	public void changeSettlementStatus(SettlementStatus settlementStatus) {
		this.settlementStatus = settlementStatus;
	}

	public void updateDetails(BigDecimal totalAmount, LocalDate startDate, LocalDate endDate) {
		this.totalAmount = totalAmount;
		this.startDate = startDate;
		this.endDate = endDate;
	}
}
