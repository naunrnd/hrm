package com.hrm.rms.skill.dto;

import jakarta.validation.constraints.NotBlank;

public record SkillUpdateRequest(
		@NotBlank(message = "name은 필수입니다.") String name,
		String category
) {
}
