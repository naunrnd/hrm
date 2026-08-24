package com.hrm.rms.skill.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record FreelancerSkillBatchCreateRequest(
		@NotEmpty(message = "skills는 최소 1건 이상 선택해야 합니다.") @Valid List<FreelancerSkillCreateRequest> skills
) {
}
