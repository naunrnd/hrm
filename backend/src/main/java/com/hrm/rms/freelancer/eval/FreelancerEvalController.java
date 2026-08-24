package com.hrm.rms.freelancer.eval;

import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.freelancer.eval.dto.FreelancerEvalRequest;
import com.hrm.rms.freelancer.eval.dto.FreelancerEvalResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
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
public class FreelancerEvalController {

	private final FreelancerEvalService freelancerEvalService;

	public FreelancerEvalController(FreelancerEvalService freelancerEvalService) {
		this.freelancerEvalService = freelancerEvalService;
	}

	@GetMapping("/api/v1/freelancers/{freelancerId}/evals")
	public ResponseEntity<List<FreelancerEvalResponse>> listByFreelancer(@PathVariable Long freelancerId) {
		return ResponseEntity.ok(freelancerEvalService.listByFreelancer(freelancerId));
	}

	@PostMapping("/api/v1/freelancers/{freelancerId}/evals")
	public ResponseEntity<FreelancerEvalResponse> create(@PathVariable Long freelancerId,
			@Valid @RequestBody FreelancerEvalRequest request, Authentication authentication) {
		FreelancerEvalResponse response = freelancerEvalService.create(freelancerId, request,
				authentication.getName());
		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@PutMapping("/api/v1/freelancers/{freelancerId}/evals/{evalId}")
	public ResponseEntity<FreelancerEvalResponse> update(@PathVariable Long freelancerId,
			@PathVariable Long evalId, @Valid @RequestBody FreelancerEvalRequest request,
			Authentication authentication) {
		return ResponseEntity.ok(
				freelancerEvalService.update(freelancerId, evalId, request, authentication.getName()));
	}

	@DeleteMapping("/api/v1/freelancers/{freelancerId}/evals/{evalId}")
	public ResponseEntity<Void> delete(@PathVariable Long freelancerId, @PathVariable Long evalId) {
		freelancerEvalService.delete(freelancerId, evalId);
		return ResponseEntity.noContent().build();
	}

	@PostMapping(value = "/api/v1/freelancers/{freelancerId}/evals/bulk-upload",
			consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<BulkUploadResult> bulkUpload(@PathVariable Long freelancerId,
			@RequestParam("file") MultipartFile file, Authentication authentication) {
		return ResponseEntity.ok(freelancerEvalService.bulkCreate(freelancerId, file, authentication.getName()));
	}
}
