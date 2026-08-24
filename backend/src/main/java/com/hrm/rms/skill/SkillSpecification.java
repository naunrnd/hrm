package com.hrm.rms.skill;

import com.hrm.rms.skill.dto.SkillSearchCondition;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class SkillSpecification {

	private SkillSpecification() {
	}

	public static Specification<Skill> filter(SkillSearchCondition condition) {
		return (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();

			if (condition.name() != null && !condition.name().isBlank()) {
				predicates.add(cb.like(cb.lower(root.get("name")), "%" + condition.name().toLowerCase() + "%"));
			}
			if (condition.category() != null && !condition.category().isBlank()) {
				predicates.add(cb.equal(root.get("category"), condition.category()));
			}

			return cb.and(predicates.toArray(new Predicate[0]));
		};
	}
}
