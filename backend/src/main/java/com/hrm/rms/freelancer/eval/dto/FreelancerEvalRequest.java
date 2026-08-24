package com.hrm.rms.freelancer.eval.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record FreelancerEvalRequest(
		Long projectId,
		@NotBlank(message = "eval_title은 필수입니다.") String evalTitle,
		@NotNull(message = "tech_score는 필수입니다.")
		@Min(value = 1, message = "tech_score는 1 이상이어야 합니다.")
		@Max(value = 5, message = "tech_score는 5 이하여야 합니다.") Integer techScore,
		@NotNull(message = "attitude_score는 필수입니다.")
		@Min(value = 1, message = "attitude_score는 1 이상이어야 합니다.")
		@Max(value = 5, message = "attitude_score는 5 이하여야 합니다.") Integer attitudeScore,
		String evalComment
) {
}
