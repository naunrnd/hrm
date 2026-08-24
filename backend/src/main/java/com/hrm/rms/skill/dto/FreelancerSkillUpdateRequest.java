package com.hrm.rms.skill.dto;

import com.hrm.rms.skill.SkillLevel;
import jakarta.validation.constraints.NotNull;

public record FreelancerSkillUpdateRequest(
		@NotNull(message = "level은 필수입니다.") SkillLevel level,
		Integer experienceMonths
) {
}
