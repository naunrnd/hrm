package com.hrm.rms.skill;

import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.skill.dto.FreelancerSkillBatchCreateRequest;
import com.hrm.rms.skill.dto.FreelancerSkillCreateRequest;
import com.hrm.rms.skill.dto.FreelancerSkillResponse;
import com.hrm.rms.skill.dto.FreelancerSkillUpdateRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class FreelancerSkillController {

	private final FreelancerSkillService freelancerSkillService;

	public FreelancerSkillController(FreelancerSkillService freelancerSkillService) {
		this.freelancerSkillService = freelancerSkillService;
	}

	@PostMapping("/api/v1/freelancers/{freelancerId}/skills")
	public ResponseEntity<FreelancerSkillResponse> addSkill(@PathVariable Long freelancerId,
			@Valid @RequestBody FreelancerSkillCreateRequest request) {
		FreelancerSkillResponse response = freelancerSkillService.addSkill(freelancerId, request);
		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@PostMapping("/api/v1/freelancers/{freelancerId}/skills/batch")
	public ResponseEntity<List<FreelancerSkillResponse>> addSkills(@PathVariable Long freelancerId,
			@Valid @RequestBody FreelancerSkillBatchCreateRequest request) {
		List<FreelancerSkillResponse> responses = freelancerSkillService.addSkills(freelancerId, request.skills());
		return ResponseEntity.status(HttpStatus.CREATED).body(responses);
	}

	@PutMapping("/api/v1/freelancers/{freelancerId}/skills/{skillId}")
	public ResponseEntity<FreelancerSkillResponse> updateLevel(@PathVariable Long freelancerId,
			@PathVariable Long skillId, @Valid @RequestBody FreelancerSkillUpdateRequest request) {
		return ResponseEntity.ok(freelancerSkillService.updateLevel(freelancerId, skillId, request));
	}

	@DeleteMapping("/api/v1/freelancers/{freelancerId}/skills/{skillId}")
	public ResponseEntity<Void> removeSkill(@PathVariable Long freelancerId, @PathVariable Long skillId) {
		freelancerSkillService.removeSkill(freelancerId, skillId);
		return ResponseEntity.noContent().build();
	}

	@PostMapping(value = "/api/v1/freelancers/{freelancerId}/skills/bulk-upload",
			consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<BulkUploadResult> bulkUpload(@PathVariable Long freelancerId,
			@RequestParam("file") MultipartFile file) {
		return ResponseEntity.ok(freelancerSkillService.bulkCreate(freelancerId, file));
	}
}
