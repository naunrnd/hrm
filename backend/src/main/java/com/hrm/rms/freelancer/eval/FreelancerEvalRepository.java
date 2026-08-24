package com.hrm.rms.freelancer.eval;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FreelancerEvalRepository extends JpaRepository<FreelancerEval, Long> {

	List<FreelancerEval> findByFreelancerIdOrderByCreatedAtDesc(Long freelancerId);
}
