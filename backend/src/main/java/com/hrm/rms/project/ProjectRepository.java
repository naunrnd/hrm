package com.hrm.rms.project;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ProjectRepository extends JpaRepository<Project, Long>, JpaSpecificationExecutor<Project> {

	List<Project> findByStatus(ProjectStatus status);

	Page<Project> findByTitleContainingIgnoreCase(String title, Pageable pageable);
}
