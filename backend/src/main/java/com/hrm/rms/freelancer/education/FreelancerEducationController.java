package com.hrm.rms.freelancer.education;

import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.freelancer.education.dto.FreelancerEducationRequest;
import com.hrm.rms.freelancer.education.dto.FreelancerEducationResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class FreelancerEducationController {

	private final FreelancerEducationService freelancerEducationService;

	public FreelancerEducationController(FreelancerEducationService freelancerEducationService) {
		this.freelancerEducationService = freelancerEducationService;
	}

	@GetMapping("/api/v1/freelancers/{freelancerId}/educations")
	public ResponseEntity<List<FreelancerEducationResponse>> listByFreelancer(@PathVariable Long freelancerId) {
		return ResponseEntity.ok(freelancerEducationService.listByFreelancer(freelancerId));
	}

	@PostMapping("/api/v1/freelancers/{freelancerId}/educations")
	public ResponseEntity<FreelancerEducationResponse> create(@PathVariable Long freelancerId,
			@Valid @RequestBody FreelancerEducationRequest request) {
		FreelancerEducationResponse response = freelancerEducationService.create(freelancerId, request);
		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@PutMapping("/api/v1/freelancers/{freelancerId}/educations/{educationId}")
	public ResponseEntity<FreelancerEducationResponse> update(@PathVariable Long freelancerId,
			@PathVariable Long educationId, @Valid @RequestBody FreelancerEducationRequest request) {
		return ResponseEntity.ok(freelancerEducationService.update(freelancerId, educationId, request));
	}

	@DeleteMapping("/api/v1/freelancers/{freelancerId}/educations/{educationId}")
	public ResponseEntity<Void> delete(@PathVariable Long freelancerId, @PathVariable Long educationId) {
		freelancerEducationService.delete(freelancerId, educationId);
		return ResponseEntity.noContent().build();
	}

	@PostMapping(value = "/api/v1/freelancers/{freelancerId}/educations/bulk-upload",
			consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<BulkUploadResult> bulkUpload(@PathVariable Long freelancerId,
			@RequestParam("file") MultipartFile file) {
		return ResponseEntity.ok(freelancerEducationService.bulkCreate(freelancerId, file));
	}
}
