package com.hrm.rms.freelancer.education.dto;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;

public record FreelancerEducationRequest(
		@NotBlank(message = "school_name은 필수입니다.") String schoolName,
		String major,
		@NotBlank(message = "degree는 필수입니다.") String degree,
		LocalDate graduationDate,
		String remark
) {
}
