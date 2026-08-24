package com.hrm.rms.skill;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "freelancer_skills",
		uniqueConstraints = @UniqueConstraint(columnNames = {"freelancer_id", "skill_id"}))
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FreelancerSkill {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	// freelancers/skills와 물리적 FK 제약을 두지 않는 논리적 참조 키.
	@Column(name = "freelancer_id", nullable = false)
	private Long freelancerId;

	@Column(name = "skill_id", nullable = false)
	private Long skillId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private SkillLevel level;

	// 해당 기술 경력(월 단위). 예: 36 = 3년
	@Column(name = "experience_months")
	private Integer experienceMonths;

	public FreelancerSkill(Long freelancerId, Long skillId, SkillLevel level, Integer experienceMonths) {
		this.freelancerId = freelancerId;
		this.skillId = skillId;
		this.level = level;
		this.experienceMonths = experienceMonths;
	}

	public void changeLevel(SkillLevel level) {
		this.level = level;
	}

	public void changeExperienceMonths(Integer experienceMonths) {
		this.experienceMonths = experienceMonths;
	}
}
