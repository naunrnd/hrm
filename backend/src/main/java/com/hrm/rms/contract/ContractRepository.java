package com.hrm.rms.contract;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ContractRepository extends JpaRepository<Contract, Long>, JpaSpecificationExecutor<Contract> {

	List<Contract> findByFreelancerId(Long freelancerId);

	List<Contract> findByFreelancerIdOrderByCreatedAtDesc(Long freelancerId);

	List<Contract> findByProjectId(Long projectId);

	List<Contract> findByStatus(ContractStatus status);

	boolean existsByProjectIdAndFreelancerId(Long projectId, Long freelancerId);
}
