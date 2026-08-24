package com.hrm.rms.project;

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
@Table(name = "projects")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Project extends BaseTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, length = 200)
	private String title;

	@Column(columnDefinition = "text")
	private String description;

	@Column(name = "start_date")
	private LocalDate startDate;

	@Column(name = "end_date")
	private LocalDate endDate;

	@Column(precision = 14, scale = 2)
	private BigDecimal budget;

	@Column(name = "required_headcount")
	private Integer requiredHeadcount;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private ProjectStatus status;

	// 발주처/고객사. 예: LG CNS, 삼성SDS, OO카드
	@Column(name = "client_name", nullable = false, length = 50)
	private String clientName;

	// 산업군 분류. 예: 금융, 공공, 제조, 유통
	@Column(name = "industry_type", length = 20)
	private String industryType;

	// 수행 역할. 예: 개발자, PL, AA, TA, PM
	@Column(nullable = false, length = 30)
	private String role;

	@Column(name = "main_task", columnDefinition = "text")
	private String mainTask;

	public Project(String title, String description, LocalDate startDate, LocalDate endDate,
			BigDecimal budget, Integer requiredHeadcount, String clientName, String industryType,
			String role, String mainTask) {
		this.title = title;
		this.description = description;
		this.startDate = startDate;
		this.endDate = endDate;
		this.budget = budget;
		this.requiredHeadcount = requiredHeadcount;
		this.status = ProjectStatus.RECRUITING;
		this.clientName = clientName;
		this.industryType = industryType;
		this.role = role;
		this.mainTask = mainTask;
	}

	public void changeStatus(ProjectStatus status) {
		this.status = status;
	}

	public void update(String title, String description, LocalDate startDate, LocalDate endDate,
			BigDecimal budget, Integer requiredHeadcount, String clientName, String industryType,
			String role, String mainTask) {
		this.title = title;
		this.description = description;
		this.startDate = startDate;
		this.endDate = endDate;
		this.budget = budget;
		this.requiredHeadcount = requiredHeadcount;
		this.clientName = clientName;
		this.industryType = industryType;
		this.role = role;
		this.mainTask = mainTask;
	}
}
