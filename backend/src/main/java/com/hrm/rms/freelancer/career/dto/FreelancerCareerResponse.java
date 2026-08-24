package com.hrm.rms.freelancer.career.dto;

import com.hrm.rms.freelancer.career.FreelancerCareer;
import java.time.LocalDate;

public record FreelancerCareerResponse(
		Long id,
		Long freelancerId,
		String projectName,
		LocalDate startDate,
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
	public static FreelancerCareerResponse from(FreelancerCareer career) {
		return new FreelancerCareerResponse(
				career.getId(),
				career.getFreelancerId(),
				career.getProjectName(),
				career.getStartDate(),
				career.getEndDate(),
				career.getClientName(),
				career.getWorkCompany(),
				career.getRole(),
				career.getIndustryType(),
				career.getMainTask(),
				career.getLanguage(),
				career.getDbms(),
				career.getTool(),
				career.getFrontendFramework(),
				career.getBackendFramework(),
				career.getOs(),
				career.getEtcEnvironment()
		);
	}
}
