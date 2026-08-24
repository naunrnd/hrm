package com.hrm.rms.contract;

import com.hrm.rms.common.dto.PageResponse;
import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.contract.dto.ContractCreateRequest;
import com.hrm.rms.contract.dto.ContractResponse;
import com.hrm.rms.contract.dto.ContractStatusUpdateRequest;
import com.hrm.rms.contract.dto.ContractUpdateRequest;
import jakarta.validation.Valid;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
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
public class ContractController {

	private final ContractService contractService;

	public ContractController(ContractService contractService) {
		this.contractService = contractService;
	}

	@GetMapping("/api/v1/contracts")
	public ResponseEntity<PageResponse<ContractResponse>> findAll(
			@RequestParam(required = false) String freelancerName,
			@RequestParam(required = false) String projectTitle,
			@PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return ResponseEntity.ok(contractService.findAll(freelancerName, projectTitle, pageable));
	}

	@GetMapping("/api/v1/contracts/{contractId}")
	public ResponseEntity<ContractResponse> findById(@PathVariable Long contractId) {
		return ResponseEntity.ok(contractService.findById(contractId));
	}

	// 목록 화면의 엑셀 다운로드. 화면에 걸린 검색 조건을 그대로 받아 페이징 없이 전체를 xlsx로 내려준다.
	@GetMapping("/api/v1/contracts/export")
	public ResponseEntity<byte[]> export(
			@RequestParam(required = false) String freelancerName,
			@RequestParam(required = false) String projectTitle) {
		byte[] content = contractService.exportToExcel(freelancerName, projectTitle);
		return ResponseEntity.ok()
				.header(HttpHeaders.CONTENT_DISPOSITION,
						"attachment; filename*=UTF-8''" + encodeFilename("계약_목록.xlsx"))
				.contentType(MediaType.parseMediaType(
						"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
				.body(content);
	}

	@GetMapping("/api/v1/contracts/me")
	public ResponseEntity<List<ContractResponse>> myContracts(Authentication authentication) {
		return ResponseEntity.ok(contractService.myContracts(authentication.getName()));
	}

	@PostMapping("/api/v1/contracts")
	public ResponseEntity<ContractResponse> create(@Valid @RequestBody ContractCreateRequest request) {
		ContractResponse response = contractService.createContract(request);
		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@PatchMapping("/api/v1/contracts/{contractId}/status")
	public ResponseEntity<ContractResponse> updateStatus(@PathVariable Long contractId,
			@Valid @RequestBody ContractStatusUpdateRequest request) {
		ContractResponse response = contractService.updateStatus(contractId, request.status());
		return ResponseEntity.ok(response);
	}

	@PutMapping("/api/v1/contracts/{contractId}")
	public ResponseEntity<ContractResponse> updateDetails(@PathVariable Long contractId,
			@Valid @RequestBody ContractUpdateRequest request) {
		return ResponseEntity.ok(contractService.updateDetails(contractId, request));
	}

	@PostMapping(value = "/api/v1/contracts/bulk-upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<BulkUploadResult> bulkUpload(@RequestParam("file") MultipartFile file) {
		return ResponseEntity.ok(contractService.bulkCreate(file));
	}

	// URLEncoder는 공백을 '+'로 인코딩하지만 RFC 5987 filename*의 percent-encoding 규칙에서
	// '+'는 문자 그대로로 해석되므로, 공백이 포함된 파일명이 깨지지 않도록 '%20'으로 바꿔준다.
	private String encodeFilename(String filename) {
		return URLEncoder.encode(filename, StandardCharsets.UTF_8).replace("+", "%20");
	}
}
