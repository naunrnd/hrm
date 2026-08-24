package com.hrm.rms.freelancer;

import com.hrm.rms.freelancer.dto.FreelancerSearchCondition;
import com.hrm.rms.skill.FreelancerSkill;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class FreelancerSpecification {

	private FreelancerSpecification() {
	}

	public static Specification<Freelancer> filter(FreelancerSearchCondition condition) {
		return (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();

			if (condition.name() != null && !condition.name().isBlank()) {
				predicates.add(cb.like(cb.lower(root.get("name")), "%" + condition.name().toLowerCase() + "%"));
			}
			if (condition.status() != null) {
				predicates.add(cb.equal(root.get("status"), condition.status()));
			}
			if (condition.kosaGrade() != null && !condition.kosaGrade().isBlank()) {
				predicates.add(cb.equal(root.get("kosaGrade"), condition.kosaGrade()));
			}
			if (condition.skillIds() != null && !condition.skillIds().isEmpty()) {
				// freelancer_skills와 물리적 FK로 연관관계를 맺지 않으므로, freelancer_id/skill_id
				// 값 기반 서브쿼리로 논리적으로 조인한다.
				Subquery<Long> skillSubquery = query.subquery(Long.class);
				Root<FreelancerSkill> skillRoot = skillSubquery.from(FreelancerSkill.class);
				skillSubquery.select(skillRoot.get("freelancerId"))
						.where(skillRoot.get("skillId").in(condition.skillIds()));
				predicates.add(root.get("id").in(skillSubquery));
			}

			return cb.and(predicates.toArray(new Predicate[0]));
		};
	}
}
