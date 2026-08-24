package com.hrm.rms.freelancer.dto;

import com.hrm.rms.freelancer.FreelancerStatus;
import com.hrm.rms.freelancer.RegistrationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

// ADMIN이 회원가입 없이(로그인 계정 없이) 직접 등록하는 프리랜서. 보통은 인력 Pool(POOL)
// 등록이지만, 필요 시 등록구분(registrationType)을 직접 지정할 수 있다.
public record FreelancerCreateRequest(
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
