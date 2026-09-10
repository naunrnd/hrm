package com.hrm.rms.project;

import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;

public final class ProjectSpecification {

	private ProjectSpecification() {
	}

	// title/status로 검색하고, restrictToVisible이 true면 "모집중" 프로젝트이거나 본인이 이미
	// 지원한(visibleProjectIds에 포함된) 프로젝트만 노출한다. FREELANCER가 아직 지원하지
	// 않은 종료/진행중 프로젝트까지 전부 보이지 않도록 하기 위함이다.
	public static Specification<Project> filter(String title, ProjectStatus status, boolean restrictToVisible,
			Set<Long> visibleProjectIds) {
		return (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();

			if (title != null && !title.isBlank()) {
				predicates.add(cb.like(cb.lower(root.get("title")), "%" + title.toLowerCase() + "%"));
			}
			if (status != null) {
				predicates.add(cb.equal(root.get("status"), status));
			}

			if (restrictToVisible) {
				Predicate recruiting = cb.equal(root.get("status"), ProjectStatus.RECRUITING);
				Predicate applied = visibleProjectIds.isEmpty()
						? cb.disjunction()
						: root.get("id").in(visibleProjectIds);
				predicates.add(cb.or(recruiting, applied));
			}

			return cb.and(predicates.toArray(new Predicate[0]));
		};
	}
}
