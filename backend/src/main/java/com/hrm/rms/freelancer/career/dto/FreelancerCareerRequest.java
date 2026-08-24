package com.hrm.rms.freelancer.career.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record FreelancerCareerRequest(
		@NotBlank(message = "project_name은 필수입니다.") String projectName,
		@NotNull(message = "start_date는 필수입니다.") LocalDate startDate,
		LocalDate endDate,
		String clientName,
		String workCompany,
		String role,
		String industryType,
		String mainTask,
		String language,
		String dbms,
		String tool,
		String frontendFramework,
		String backendFramework,
		String os,
		String etcEnvironment
) {
}
