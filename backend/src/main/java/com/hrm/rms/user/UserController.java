package com.hrm.rms.user;

import com.hrm.rms.common.dto.PageResponse;
import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.user.dto.UserCreateRequest;
import com.hrm.rms.user.dto.UserResponse;
import com.hrm.rms.user.dto.UserRoleUpdateRequest;
import com.hrm.rms.user.dto.UserStatusUpdateRequest;
import jakarta.validation.Valid;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class UserController {

	private final UserService userService;

	public UserController(UserService userService) {
		this.userService = userService;
	}

	@GetMapping("/api/v1/users")
	public ResponseEntity<PageResponse<UserResponse>> findAll(
			@RequestParam(required = false) String name,
			@RequestParam(required = false) Role role,
			@RequestParam(required = false) UserStatus status,
			@PageableDefault(size = 10, sort = "name") Pageable pageable) {
		return ResponseEntity.ok(userService.findAll(name, role, status, pageable));
	}

	// 목록 화면의 엑셀 다운로드. 화면에 걸린 검색 조건을 그대로 받아 페이징 없이 전체를 xlsx로 내려준다.
	@GetMapping("/api/v1/users/export")
	public ResponseEntity<byte[]> export(
			@RequestParam(required = false) String name,
			@RequestParam(required = false) Role role,
			@RequestParam(required = false) UserStatus status) {
		byte[] content = userService.exportToExcel(name, role, status);
		return ResponseEntity.ok()
				.header(HttpHeaders.CONTENT_DISPOSITION,
						"attachment; filename*=UTF-8''" + encodeFilename("사용자_목록.xlsx"))
				.contentType(MediaType.parseMediaType(
						"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
				.body(content);
	}

	@PostMapping("/api/v1/users")
	public ResponseEntity<UserResponse> create(@Valid @RequestBody UserCreateRequest request) {
		UserResponse response = userService.create(request);
		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@PatchMapping("/api/v1/users/{id}/role")
	public ResponseEntity<UserResponse> changeRole(@PathVariable Long id,
			@Valid @RequestBody UserRoleUpdateRequest request) {
		return ResponseEntity.ok(userService.changeRole(id, request.role()));
	}

	@PatchMapping("/api/v1/users/{id}/status")
	public ResponseEntity<UserResponse> changeStatus(@PathVariable Long id,
			@Valid @RequestBody UserStatusUpdateRequest request) {
		return ResponseEntity.ok(userService.changeStatus(id, request.status()));
	}

	@PostMapping(value = "/api/v1/users/bulk-upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<BulkUploadResult> bulkUpload(@RequestParam("file") MultipartFile file) {
		return ResponseEntity.ok(userService.bulkCreate(file));
	}

	// URLEncoder는 공백을 '+'로 인코딩하지만 RFC 5987 filename*의 percent-encoding 규칙에서
	// '+'는 문자 그대로로 해석되므로, 공백이 포함된 파일명이 깨지지 않도록 '%20'으로 바꿔준다.
	private String encodeFilename(String filename) {
		return URLEncoder.encode(filename, StandardCharsets.UTF_8).replace("+", "%20");
	}
}
