package com.hrm.rms.freelancer.eval;

import com.hrm.rms.common.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "freelancer_eval")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FreelancerEval extends BaseTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	// freelancers/projects/users와 물리적 FK 제약을 두지 않는 논리적 참조 키.
	@Column(name = "freelancer_id", nullable = false)
	private Long freelancerId;

	// 우리 회사에서 진행한 프로젝트 투입 건에 대한 평가일 때만 연결. 인터뷰/서류전형 등은 null.
	@Column(name = "project_id")
	private Long projectId;

	// 평가 제목. 투입됐던 프로젝트명 또는 인터뷰/서류전형 등의 제목
	@Column(name = "eval_title", nullable = false, length = 100)
	private String evalTitle;

	// 평가자. users 테이블에서 role=ADMIN인 관리자만 지정 가능 (FreelancerEvalService에서 검증)
	@Column(name = "evaluator_id", nullable = false)
	private Long evaluatorId;

	// 기술 역량 점수 1~5점
	@Column(name = "tech_score", nullable = false)
	private Integer techScore;

	// 근태/협업 점수 1~5점
	@Column(name = "attitude_score", nullable = false)
	private Integer attitudeScore;

	@Column(name = "eval_comment", columnDefinition = "text")
	private String evalComment;

	public FreelancerEval(Long freelancerId, Long projectId, String evalTitle, Long evaluatorId,
			Integer techScore, Integer attitudeScore, String evalComment) {
		this.freelancerId = freelancerId;
		this.projectId = projectId;
		this.evalTitle = evalTitle;
		this.evaluatorId = evaluatorId;
		this.techScore = techScore;
		this.attitudeScore = attitudeScore;
		this.evalComment = evalComment;
	}

	public void update(Long projectId, String evalTitle, Long evaluatorId, Integer techScore,
			Integer attitudeScore, String evalComment) {
		this.projectId = projectId;
		this.evalTitle = evalTitle;
		this.evaluatorId = evaluatorId;
		this.techScore = techScore;
		this.attitudeScore = attitudeScore;
		this.evalComment = evalComment;
	}
}
