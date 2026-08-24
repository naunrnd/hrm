package com.hrm.rms.freelancer.career;

import com.hrm.rms.common.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

// 프리랜서가 당사(계약/프로젝트 테이블) 외부에서 수행한 프로젝트 경력.
// projects/contracts는 당사가 발주·계약을 관리하는 프로젝트만 담고, 이 테이블은
// 프리랜서의 이력서상 경력사항(타사 근무 이력)을 별도로 보관한다.
@Getter
@Entity
@Table(name = "freelancer_careers")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FreelancerCareer extends BaseTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	// freelancers와 물리적 FK 제약을 두지 않는 논리적 참조 키.
	@Column(name = "freelancer_id", nullable = false)
	private Long freelancerId;

	@Column(name = "project_name", nullable = false, length = 200)
	private String projectName;

	@Column(name = "start_date", nullable = false)
	private LocalDate startDate;

	@Column(name = "end_date")
	private LocalDate endDate;

	// 고객사(발주처). 예: 삼성SDS, OO은행
	@Column(name = "client_name", length = 100)
	private String clientName;

	// 근무회사. 프리랜서가 소속되어 근무한 회사(파트너사/도급사 등)
	@Column(name = "work_company", length = 100)
	private String workCompany;

	// 수행 역할. 예: 개발자, PL, AA, TA, PM
	@Column(length = 100)
	private String role;

	// 산업군 분류. 예: 금융, 공공, 제조, 유통
	@Column(name = "industry_type", length = 50)
	private String industryType;

	@Column(name = "main_task", columnDefinition = "text")
	private String mainTask;

	@Column(length = 200)
	private String language;

	@Column(length = 200)
	private String dbms;

	@Column(length = 200)
	private String tool;

	@Column(name = "frontend_framework", length = 200)
	private String frontendFramework;

	@Column(name = "backend_framework", length = 200)
	private String backendFramework;

	@Column(length = 200)
	private String os;

	@Column(name = "etc_environment", columnDefinition = "text")
	private String etcEnvironment;

	public FreelancerCareer(Long freelancerId, String projectName, LocalDate startDate, LocalDate endDate,
			String clientName, String workCompany, String role, String industryType, String mainTask,
			String language, String dbms, String tool, String frontendFramework, String backendFramework,
			String os, String etcEnvironment) {
		this.freelancerId = freelancerId;
		this.projectName = projectName;
		this.startDate = startDate;
		this.endDate = endDate;
		this.clientName = clientName;
		this.workCompany = workCompany;
		this.role = role;
		this.industryType = industryType;
		this.mainTask = mainTask;
		this.language = language;
		this.dbms = dbms;
		this.tool = tool;
		this.frontendFramework = frontendFramework;
		this.backendFramework = backendFramework;
		this.os = os;
		this.etcEnvironment = etcEnvironment;
	}

	public void update(String projectName, LocalDate startDate, LocalDate endDate, String clientName,
			String workCompany, String role, String industryType, String mainTask, String language, String dbms,
			String tool, String frontendFramework, String backendFramework, String os, String etcEnvironment) {
		this.projectName = projectName;
		this.startDate = startDate;
		this.endDate = endDate;
		this.clientName = clientName;
		this.workCompany = workCompany;
		this.role = role;
		this.industryType = industryType;
		this.mainTask = mainTask;
		this.language = language;
		this.dbms = dbms;
		this.tool = tool;
		this.frontendFramework = frontendFramework;
		this.backendFramework = backendFramework;
		this.os = os;
		this.etcEnvironment = etcEnvironment;
	}
}
