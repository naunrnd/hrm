package com.hrm.rms.freelancer.education.dto;

import com.hrm.rms.freelancer.education.FreelancerEducation;
import java.time.LocalDate;

public record FreelancerEducationResponse(
		Long id,
		Long freelancerId,
		String schoolName,
		String major,
		String degree,
		LocalDate graduationDate,
		String remark
) {
	public static FreelancerEducationResponse from(FreelancerEducation education) {
		return new FreelancerEducationResponse(
				education.getId(),
				education.getFreelancerId(),
				education.getSchoolName(),
				education.getMajor(),
				education.getDegree(),
				education.getGraduationDate(),
				education.getRemark()
		);
	}
}
