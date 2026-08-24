package com.hrm.rms.freelancer.career;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FreelancerCareerRepository extends JpaRepository<FreelancerCareer, Long> {

	List<FreelancerCareer> findByFreelancerIdOrderByStartDateDescCreatedAtDesc(Long freelancerId);
}
