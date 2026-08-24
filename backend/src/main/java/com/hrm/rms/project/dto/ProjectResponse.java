package com.hrm.rms.project.dto;

import com.hrm.rms.project.Project;
import com.hrm.rms.project.ProjectStatus;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ProjectResponse(
		Long id,
		String title,
		String description,
		LocalDate startDate,
		LocalDate endDate,
		BigDecimal budget,
		Integer requiredHeadcount,
		ProjectStatus status,
		String clientName,
		String industryType,
		String role,
		String mainTask
) {
	public static ProjectResponse from(Project project) {
		return new ProjectResponse(
				project.getId(),
				project.getTitle(),
				project.getDescription(),
				project.getStartDate(),
				project.getEndDate(),
				project.getBudget(),
				project.getRequiredHeadcount(),
				project.getStatus(),
				project.getClientName(),
				project.getIndustryType(),
				project.getRole(),
				project.getMainTask()
		);
	}
}
