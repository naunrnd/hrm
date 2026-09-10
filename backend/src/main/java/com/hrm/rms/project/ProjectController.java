package com.hrm.rms.project;

import com.hrm.rms.common.dto.PageResponse;
import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.contract.ContractService;
import com.hrm.rms.contract.dto.ContractResponse;
import com.hrm.rms.project.dto.ProjectCreateRequest;
import com.hrm.rms.project.dto.ProjectResponse;
import com.hrm.rms.project.dto.ProjectStatusUpdateRequest;
import com.hrm.rms.project.dto.ProjectUpdateRequest;
import jakarta.validation.Valid;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class ProjectController {

	private final ProjectService projectService;
	private final ContractService contractService;

	public ProjectController(ProjectService projectService, ContractService contractService) {
		this.projectService = projectService;
		this.contractService = contractService;
	}

	@GetMapping("/api/v1/projects")
	public ResponseEntity<PageResponse<ProjectResponse>> findAll(
			@RequestParam(required = false) String title,
			@RequestParam(required = false) ProjectStatus status,
			@PageableDefault(size = 10) Pageable pageable,
			Authentication authentication) {
		return ResponseEntity.ok(projectService.findAll(title, status, pageable, authentication));
	}

	@GetMapping("/api/v1/projects/{id}")
	public ResponseEntity<ProjectResponse> findById(@PathVariable Long id) {
		return ResponseEntity.ok(projectService.findById(id));
	}

	// 목록 화면의 엑셀 다운로드. 화면에 걸린 검색 조건을 그대로 받아 페이징 없이 전체를 xlsx로 내려준다.
	// ADMIN 전용(SecurityConfig)이므로 FREELANCER 노출 제한 없이 전체 프로젝트를 대상으로 한다.
	@GetMapping("/api/v1/projects/export")
	public ResponseEntity<byte[]> export(@RequestParam(required = false) String title,
			@RequestParam(required = false) ProjectStatus status) {
		byte[] content = projectService.exportToExcel(title, status);
		return ResponseEntity.ok()
				.header(HttpHeaders.CONTENT_DISPOSITION,
						"attachment; filename*=UTF-8''" + encodeFilename("프로젝트_목록.xlsx"))
				.contentType(MediaType.parseMediaType(
						"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
				.body(content);
	}

	@PostMapping("/api/v1/projects")
	public ResponseEntity<ProjectResponse> create(@Valid @RequestBody ProjectCreateRequest request) {
		ProjectResponse response = projectService.create(request);
		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@PutMapping("/api/v1/projects/{id}")
	public ResponseEntity<ProjectResponse> update(@PathVariable Long id,
			@Valid @RequestBody ProjectUpdateRequest request) {
		return ResponseEntity.ok(projectService.update(id, request));
	}

	@PatchMapping("/api/v1/projects/{id}/status")
	public ResponseEntity<ProjectResponse> changeStatus(@PathVariable Long id,
			@Valid @RequestBody ProjectStatusUpdateRequest request) {
		return ResponseEntity.ok(projectService.changeStatus(id, request.status()));
	}

	@PostMapping(value = "/api/v1/projects/bulk-upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<BulkUploadResult> bulkUpload(@RequestParam("file") MultipartFile file) {
		return ResponseEntity.ok(projectService.bulkCreate(file));
	}

	@PostMapping("/api/v1/projects/{id}/apply")
	public ResponseEntity<ContractResponse> apply(@PathVariable Long id, Authentication authentication) {
		ContractResponse response = contractService.apply(id, authentication.getName());
		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@GetMapping("/api/v1/projects/{id}/applicants")
	public ResponseEntity<List<ContractResponse>> applicants(@PathVariable Long id) {
		return ResponseEntity.ok(contractService.findByProject(id));
	}

	// URLEncoder는 공백을 '+'로 인코딩하지만 RFC 5987 filename*의 percent-encoding 규칙에서
	// '+'는 문자 그대로로 해석되므로, 공백이 포함된 파일명이 깨지지 않도록 '%20'으로 바꿔준다.
	private String encodeFilename(String filename) {
		return URLEncoder.encode(filename, StandardCharsets.UTF_8).replace("+", "%20");
	}
}
