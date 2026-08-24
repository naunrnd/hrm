package com.hrm.rms.contract;

import com.hrm.rms.freelancer.Freelancer;
import com.hrm.rms.project.Project;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class ContractSpecification {

	private ContractSpecification() {
	}

	public static Specification<Contract> filter(String freelancerName, String projectTitle) {
		return (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();

			// freelancers/projects와 물리적 FK로 연관관계를 맺지 않으므로, 이름/제목 조건은
			// freelancer_id/project_id 값 기반 서브쿼리로 논리적으로 조인한다.
			if (freelancerName != null && !freelancerName.isBlank()) {
				Subquery<Long> subquery = query.subquery(Long.class);
				Root<Freelancer> freelancerRoot = subquery.from(Freelancer.class);
				subquery.select(freelancerRoot.get("id"))
						.where(cb.like(cb.lower(freelancerRoot.get("name")), "%" + freelancerName.toLowerCase() + "%"));
				predicates.add(root.get("freelancerId").in(subquery));
			}
			if (projectTitle != null && !projectTitle.isBlank()) {
				Subquery<Long> subquery = query.subquery(Long.class);
				Root<Project> projectRoot = subquery.from(Project.class);
				subquery.select(projectRoot.get("id"))
						.where(cb.like(cb.lower(projectRoot.get("title")), "%" + projectTitle.toLowerCase() + "%"));
				predicates.add(root.get("projectId").in(subquery));
			}

			return cb.and(predicates.toArray(new Predicate[0]));
		};
	}
}
