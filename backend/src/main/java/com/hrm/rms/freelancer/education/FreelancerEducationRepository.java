package com.hrm.rms.freelancer.education;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FreelancerEducationRepository extends JpaRepository<FreelancerEducation, Long> {

	List<FreelancerEducation> findByFreelancerIdOrderByCreatedAtDesc(Long freelancerId);
}
