package com.hrm.rms.skill;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FreelancerSkillRepository extends JpaRepository<FreelancerSkill, Long> {

	List<FreelancerSkill> findByFreelancerId(Long freelancerId);

	List<FreelancerSkill> findByFreelancerIdIn(Collection<Long> freelancerIds);

	Optional<FreelancerSkill> findByFreelancerIdAndSkillId(Long freelancerId, Long skillId);

	boolean existsByFreelancerIdAndSkillId(Long freelancerId, Long skillId);

	void deleteByFreelancerIdAndSkillId(Long freelancerId, Long skillId);
}
