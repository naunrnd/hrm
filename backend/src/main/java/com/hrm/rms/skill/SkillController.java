package com.hrm.rms.skill;

import com.hrm.rms.common.dto.PageResponse;
import com.hrm.rms.skill.dto.SkillCreateRequest;
import com.hrm.rms.skill.dto.SkillResponse;
import com.hrm.rms.skill.dto.SkillSearchCondition;
import com.hrm.rms.skill.dto.SkillUpdateRequest;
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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SkillController {

	private final SkillService skillService;

	public SkillController(SkillService skillService) {
		this.skillService = skillService;
	}

	@GetMapping("/api/v1/skills")
	public ResponseEntity<List<SkillResponse>> findAll() {
		return ResponseEntity.ok(skillService.findAll());
	}

	// 기술관리 화면 전용 페이징+검색 조회. 기술 선택 체크박스 등에서 쓰는 위 findAll()(전체 목록)과 별개다.
	@GetMapping("/api/v1/skills/search")
	public ResponseEntity<PageResponse<SkillResponse>> search(
			@RequestParam(required = false) String name,
			@RequestParam(required = false) String category,
			@PageableDefault(size = 10, sort = "name") Pageable pageable) {
		var condition = new SkillSearchCondition(name, category);
		return ResponseEntity.ok(skillService.search(condition, pageable));
	}

	@PostMapping("/api/v1/skills")
	public ResponseEntity<SkillResponse> create(@Valid @RequestBody SkillCreateRequest request) {
		SkillResponse response = skillService.create(request);
		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@PutMapping("/api/v1/skills/{id}")
	public ResponseEntity<SkillResponse> update(@PathVariable Long id,
			@Valid @RequestBody SkillUpdateRequest request) {
		return ResponseEntity.ok(skillService.update(id, request));
	}

	// 목록 화면의 엑셀 다운로드. 화면에 걸린 검색 조건을 그대로 받아 페이징 없이 전체를 xlsx로 내려준다.
	@GetMapping("/api/v1/skills/export")
	public ResponseEntity<byte[]> export(
			@RequestParam(required = false) String name,
			@RequestParam(required = false) String category) {
		var condition = new SkillSearchCondition(name, category);
		byte[] content = skillService.exportToExcel(condition);
		return ResponseEntity.ok()
				.header(HttpHeaders.CONTENT_DISPOSITION,
						"attachment; filename*=UTF-8''" + encodeFilename("기술_목록.xlsx"))
				.contentType(MediaType.parseMediaType(
						"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
				.body(content);
	}

	// URLEncoder는 공백을 '+'로 인코딩하지만 RFC 5987 filename*의 percent-encoding 규칙에서
	// '+'는 문자 그대로로 해석되므로, 공백이 포함된 파일명이 깨지지 않도록 '%20'으로 바꿔준다.
	private String encodeFilename(String filename) {
		return URLEncoder.encode(filename, StandardCharsets.UTF_8).replace("+", "%20");
	}
}
