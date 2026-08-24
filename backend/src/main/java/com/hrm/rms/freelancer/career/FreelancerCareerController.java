package com.hrm.rms.freelancer.career;

import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.freelancer.career.dto.FreelancerCareerRequest;
import com.hrm.rms.freelancer.career.dto.FreelancerCareerResponse;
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
public class FreelancerCareerController {

	private final FreelancerCareerService freelancerCareerService;

	public FreelancerCareerController(FreelancerCareerService freelancerCareerService) {
		this.freelancerCareerService = freelancerCareerService;
	}

	@GetMapping("/api/v1/freelancers/{freelancerId}/careers")
	public ResponseEntity<List<FreelancerCareerResponse>> listByFreelancer(@PathVariable Long freelancerId) {
		return ResponseEntity.ok(freelancerCareerService.listByFreelancer(freelancerId));
	}

	@PostMapping("/api/v1/freelancers/{freelancerId}/careers")
	public ResponseEntity<FreelancerCareerResponse> create(@PathVariable Long freelancerId,
			@Valid @RequestBody FreelancerCareerRequest request) {
		FreelancerCareerResponse response = freelancerCareerService.create(freelancerId, request);
		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@PutMapping("/api/v1/freelancers/{freelancerId}/careers/{careerId}")
	public ResponseEntity<FreelancerCareerResponse> update(@PathVariable Long freelancerId,
			@PathVariable Long careerId, @Valid @RequestBody FreelancerCareerRequest request) {
		return ResponseEntity.ok(freelancerCareerService.update(freelancerId, careerId, request));
	}

	@DeleteMapping("/api/v1/freelancers/{freelancerId}/careers/{careerId}")
	public ResponseEntity<Void> delete(@PathVariable Long freelancerId, @PathVariable Long careerId) {
		freelancerCareerService.delete(freelancerId, careerId);
		return ResponseEntity.noContent().build();
	}

	@PostMapping(value = "/api/v1/freelancers/{freelancerId}/careers/bulk-upload",
			consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<BulkUploadResult> bulkUpload(@PathVariable Long freelancerId,
			@RequestParam("file") MultipartFile file) {
		return ResponseEntity.ok(freelancerCareerService.bulkCreate(freelancerId, file));
	}
}
