package com.hrm.rms.freelancer.dto;

import com.hrm.rms.freelancer.FreelancerStatus;
import java.util.List;

public record FreelancerSearchCondition(
		String name,
		List<Long> skillIds,
		FreelancerStatus status,
		String kosaGrade
) {
}
