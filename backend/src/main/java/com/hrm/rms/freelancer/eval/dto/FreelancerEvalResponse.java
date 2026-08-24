package com.hrm.rms.freelancer.eval.dto;

import com.hrm.rms.freelancer.eval.FreelancerEval;
import java.time.LocalDateTime;

public record FreelancerEvalResponse(
		Long id,
		Long freelancerId,
		Long projectId,
		String projectTitle,
		String evalTitle,
		Long evaluatorId,
		String evaluatorEmail,
		Integer techScore,
		Integer attitudeScore,
		String evalComment,
		LocalDateTime createdAt
) {
	// freelancer_eval은 freelancers/projects/users와 물리적 FK로 연관관계를 맺지 않으므로,
	// 표시에 필요한 프로젝트명/평가자 이메일은 호출부에서 조회해 전달한다.
	public static FreelancerEvalResponse from(FreelancerEval eval, String projectTitle, String evaluatorEmail) {
		return new FreelancerEvalResponse(
				eval.getId(),
				eval.getFreelancerId(),
				eval.getProjectId(),
				projectTitle,
				eval.getEvalTitle(),
				eval.getEvaluatorId(),
				evaluatorEmail,
				eval.getTechScore(),
				eval.getAttitudeScore(),
				eval.getEvalComment(),
				eval.getCreatedAt()
		);
	}
}
