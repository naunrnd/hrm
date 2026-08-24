package com.hrm.rms.freelancer.dto;

import com.hrm.rms.freelancer.FreelancerStatus;
import com.hrm.rms.freelancer.RegistrationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record FreelancerUpdateRequest(
		@NotBlank(message = "name은 필수입니다.") String name,
		String phone,
		String landlinePhone,
		@NotNull(message = "status는 필수입니다.") FreelancerStatus status,
		LocalDate availableDate,
		LocalDate birthDate,
		String gender,
		String kosaGrade,
		Integer desiredCost,
		String workRegion,
		String remark,
		String email,
		String finalEducation,
		String partnerCompany,
		@NotNull(message = "registrationType은 필수입니다.") RegistrationType registrationType,
		String ratingComment
) {
}
