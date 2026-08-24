package com.hrm.rms.skill.dto;

import jakarta.validation.constraints.NotBlank;

public record SkillCreateRequest(
		@NotBlank(message = "name은 필수입니다.") String name,
		String category
) {
}
