package com.hrm.rms.freelancer;

import com.hrm.rms.common.dto.PageResponse;
import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.freelancer.careerprofile.CareerProfileDocumentService;
import com.hrm.rms.freelancer.careerprofile.CareerProfilePptxDocumentService;
import com.hrm.rms.freelancer.dto.FreelancerCreateRequest;
import com.hrm.rms.freelancer.dto.FreelancerResponse;
import com.hrm.rms.freelancer.dto.FreelancerSearchCondition;
import com.hrm.rms.freelancer.dto.FreelancerUpdateRequest;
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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class FreelancerController {

	private final FreelancerService freelancerService;
	private final CareerProfileDocumentService careerProfileDocumentService;
	private final CareerProfilePptxDocumentService careerProfilePptxDocumentService;

	public FreelancerController(FreelancerService freelancerService,
			CareerProfileDocumentService careerProfileDocumentService,
			CareerProfilePptxDocumentService careerProfilePptxDocumentService) {
		this.freelancerService = freelancerService;
		this.careerProfileDocumentService = careerProfileDocumentService;
		this.careerProfilePptxDocumentService = careerProfilePptxDocumentService;
	}

	@GetMapping("/api/v1/freelancers")
	public ResponseEntity<PageResponse<FreelancerResponse>> search(
			@RequestParam(required = false) String name,
			@RequestParam(required = false) List<Long> skillIds,
			@RequestParam(required = false) FreelancerStatus status,
			@RequestParam(required = false) String kosaGrade,
			@PageableDefault(size = 10, sort = "name") Pageable pageable) {
		var condition = new FreelancerSearchCondition(name, skillIds, status, kosaGrade);
		return ResponseEntity.ok(freelancerService.search(condition, pageable));
	}

	// 목록 화면의 엑셀 다운로드. 화면에 걸린 검색 조건을 그대로 받아 페이징 없이 전체를 xlsx로 내려준다.
	@GetMapping("/api/v1/freelancers/export")
	public ResponseEntity<byte[]> export(
			@RequestParam(required = false) String name,
			@RequestParam(required = false) List<Long> skillIds,
			@RequestParam(required = false) FreelancerStatus status,
			@RequestParam(required = false) String kosaGrade) {
		var condition = new FreelancerSearchCondition(name, skillIds, status, kosaGrade);
		byte[] content = freelancerService.exportToExcel(condition);
		return ResponseEntity.ok()
				.header(HttpHeaders.CONTENT_DISPOSITION,
						"attachment; filename*=UTF-8''" + encodeFilename("프리랜서_목록.xlsx"))
				.contentType(MediaType.parseMediaType(
						"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
				.body(content);
	}

	@PostMapping("/api/v1/freelancers")
	public ResponseEntity<FreelancerResponse> create(@Valid @RequestBody FreelancerCreateRequest request) {
		FreelancerResponse response = freelancerService.create(request);
		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@PostMapping(value = "/api/v1/freelancers/bulk-upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<BulkUploadResult> bulkUpload(@RequestParam("file") MultipartFile file) {
		return ResponseEntity.ok(freelancerService.bulkCreate(file));
	}

	@GetMapping("/api/v1/freelancers/{id}")
	public ResponseEntity<FreelancerResponse> getById(@PathVariable Long id) {
		return ResponseEntity.ok(freelancerService.getById(id));
	}

	@PutMapping("/api/v1/freelancers/{id}")
	public ResponseEntity<FreelancerResponse> update(@PathVariable Long id,
			@Valid @RequestBody FreelancerUpdateRequest request) {
		return ResponseEntity.ok(freelancerService.update(id, request));
	}

	@GetMapping("/api/v1/freelancers/me")
	public ResponseEntity<FreelancerResponse> getMyProfile(Authentication authentication) {
		return ResponseEntity.ok(freelancerService.getMyProfile(authentication.getName()));
	}

	@PutMapping("/api/v1/freelancers/me")
	public ResponseEntity<FreelancerResponse> updateMyProfile(@Valid @RequestBody FreelancerUpdateRequest request,
			Authentication authentication) {
		return ResponseEntity.ok(freelancerService.updateMyProfile(authentication.getName(), request));
	}

	// 프리랜서 상세화면의 "경력소개서 다운로드". 당사 사내양식(경력소개서)에 맞춰 워드 문서를 생성한다.
	// 평가(FreelancerEval)는 대외비 성격이라 문서 내용에서 제외한다.
	@GetMapping("/api/v1/freelancers/{id}/career-profile")
	public ResponseEntity<byte[]> downloadCareerProfile(@PathVariable Long id) {
		byte[] content = careerProfileDocumentService.generate(id);
		String filename = careerProfileDocumentService.buildFileName(id);
		return ResponseEntity.ok()
				.header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encodeFilename(filename))
				.contentType(MediaType.parseMediaType(
						"application/vnd.openxmlformats-officedocument.wordprocessingml.document"))
				.body(content);
	}

	// 프리랜서 상세화면의 "경력소개서 다운로드(핑거양식)". 고객사(핑거) 제출용 투입인력 이력사항
	// PPTX 템플릿에 맞춰 문서를 생성한다.
	@GetMapping("/api/v1/freelancers/{id}/career-profile-pptx")
	public ResponseEntity<byte[]> downloadCareerProfilePptx(@PathVariable Long id) {
		byte[] content = careerProfilePptxDocumentService.generate(id);
		String filename = careerProfilePptxDocumentService.buildFileName(id);
		return ResponseEntity.ok()
				.header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encodeFilename(filename))
				.contentType(MediaType.parseMediaType(
						"application/vnd.openxmlformats-officedocument.presentationml.presentation"))
				.body(content);
	}

	// URLEncoder는 공백을 '+'로 인코딩하지만 RFC 5987 filename*의 percent-encoding 규칙에서
	// '+'는 문자 그대로로 해석되므로, 공백이 포함된 파일명이 깨지지 않도록 '%20'으로 바꿔준다.
	private String encodeFilename(String filename) {
		return URLEncoder.encode(filename, StandardCharsets.UTF_8).replace("+", "%20");
	}
}
