package com.hrm.rms.freelancer.dto;

import com.hrm.rms.freelancer.Freelancer;
import com.hrm.rms.freelancer.FreelancerStatus;
import com.hrm.rms.freelancer.RegistrationType;
import com.hrm.rms.skill.dto.FreelancerSkillResponse;
import java.time.LocalDate;
import java.util.List;

public record FreelancerResponse(
		Long id,
		String name,
		String phone,
		String landlinePhone,
		FreelancerStatus status,
		LocalDate availableDate,
		String ratingGrade,
		String ratingComment,
		RegistrationType registrationType,
		LocalDate birthDate,
		String gender,
		String kosaGrade,
		Integer desiredCost,
		String workRegion,
		String remark,
		String email,
		String finalEducation,
		String partnerCompany,
		List<FreelancerSkillResponse> skills
) {
	public static FreelancerResponse from(Freelancer freelancer, List<FreelancerSkillResponse> skills) {
		return new FreelancerResponse(
				freelancer.getId(),
				freelancer.getName(),
				freelancer.getPhone(),
				freelancer.getLandlinePhone(),
				freelancer.getStatus(),
				freelancer.getAvailableDate(),
				freelancer.getRatingGrade(),
				freelancer.getRatingComment(),
				freelancer.getRegistrationType(),
				freelancer.getBirthDate(),
				freelancer.getGender(),
				freelancer.getKosaGrade(),
				freelancer.getDesiredCost(),
				freelancer.getWorkRegion(),
				freelancer.getRemark(),
				freelancer.getEmail(),
				freelancer.getFinalEducation(),
				freelancer.getPartnerCompany(),
				skills
		);
	}
}
