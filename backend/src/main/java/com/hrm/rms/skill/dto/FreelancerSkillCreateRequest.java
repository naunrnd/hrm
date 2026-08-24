package com.hrm.rms.skill.dto;

import com.hrm.rms.skill.SkillLevel;
import jakarta.validation.constraints.NotNull;

public record FreelancerSkillCreateRequest(
		@NotNull(message = "skill_id는 필수입니다.") Long skillId,
		@NotNull(message = "level은 필수입니다.") SkillLevel level,
		Integer experienceMonths
) {
}
