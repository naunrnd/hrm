package com.hrm.rms.skill.dto;

import com.hrm.rms.skill.FreelancerSkill;
import com.hrm.rms.skill.Skill;
import com.hrm.rms.skill.SkillLevel;

public record FreelancerSkillResponse(
		Long skillId,
		String skillName,
		String category,
		SkillLevel level,
		Integer experienceMonths
) {
	// freelancer_skills는 skills와 물리적 FK로 연관관계를 맺지 않으므로, 표시에 필요한
	// Skill을 호출부에서 별도로 조회해 전달한다. 물리적 FK가 없어 DB가 참조 무결성을
	// 보장하지 않으므로, 참조하는 skill이 이미 삭제된 경우에도 예외 없이 표시할 수 있도록
	// skillId만 채우고 이름/분류는 null로 둔다.
	public static FreelancerSkillResponse from(FreelancerSkill freelancerSkill, Skill skill) {
		return new FreelancerSkillResponse(
				freelancerSkill.getSkillId(),
				skill != null ? skill.getName() : null,
				skill != null ? skill.getCategory() : null,
				freelancerSkill.getLevel(),
				freelancerSkill.getExperienceMonths()
		);
	}
}
