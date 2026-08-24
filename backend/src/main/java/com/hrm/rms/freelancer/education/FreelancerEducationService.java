package com.hrm.rms.freelancer.education;

import com.hrm.rms.common.exception.ResourceNotFoundException;
import com.hrm.rms.common.excel.ExcelRowReader;
import com.hrm.rms.common.excel.ExcelValueParser;
import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.common.excel.dto.BulkUploadRowError;
import com.hrm.rms.freelancer.FreelancerRepository;
import com.hrm.rms.freelancer.education.dto.FreelancerEducationRequest;
import com.hrm.rms.freelancer.education.dto.FreelancerEducationResponse;
import jakarta.validation.Validator;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional(readOnly = true)
public class FreelancerEducationService {

	private final FreelancerEducationRepository freelancerEducationRepository;
	private final FreelancerRepository freelancerRepository;
	private final Validator validator;

	public FreelancerEducationService(FreelancerEducationRepository freelancerEducationRepository,
			FreelancerRepository freelancerRepository, Validator validator) {
		this.freelancerEducationRepository = freelancerEducationRepository;
		this.freelancerRepository = freelancerRepository;
		this.validator = validator;
	}

	public List<FreelancerEducationResponse> listByFreelancer(Long freelancerId) {
		return freelancerEducationRepository.findByFreelancerIdOrderByCreatedAtDesc(freelancerId).stream()
				.map(FreelancerEducationResponse::from)
				.toList();
	}

	@Transactional
	public FreelancerEducationResponse create(Long freelancerId, FreelancerEducationRequest request) {
		if (!freelancerRepository.existsById(freelancerId)) {
			throw new ResourceNotFoundException("프리랜서를 찾을 수 없습니다. id=" + freelancerId);
		}

		FreelancerEducation education = new FreelancerEducation(freelancerId, request.schoolName(), request.major(),
				request.degree(), request.graduationDate(), request.remark());
		return FreelancerEducationResponse.from(freelancerEducationRepository.save(education));
	}

	@Transactional
	public FreelancerEducationResponse update(Long freelancerId, Long educationId, FreelancerEducationRequest request) {
		FreelancerEducation education = getOwnedEducation(freelancerId, educationId);
		education.update(request.schoolName(), request.major(), request.degree(), request.graduationDate(),
				request.remark());
		return FreelancerEducationResponse.from(education);
	}

	@Transactional
	public void delete(Long freelancerId, Long educationId) {
		FreelancerEducation education = getOwnedEducation(freelancerId, educationId);
		freelancerEducationRepository.delete(education);
	}

	private FreelancerEducation getOwnedEducation(Long freelancerId, Long educationId) {
		FreelancerEducation education = freelancerEducationRepository.findById(educationId)
				.orElseThrow(() -> new ResourceNotFoundException("학력 정보를 찾을 수 없습니다. id=" + educationId));

		if (!education.getFreelancerId().equals(freelancerId)) {
			throw new ResourceNotFoundException("학력 정보를 찾을 수 없습니다. id=" + educationId);
		}
		return education;
	}

	@Transactional
	public BulkUploadResult bulkCreate(Long freelancerId, MultipartFile file) {
		List<Map<String, String>> rows = ExcelRowReader.read(file);
		List<BulkUploadRowError> errors = new ArrayList<>();
		int rowNumber = 1;
		for (Map<String, String> row : rows) {
			rowNumber++;
			try {
				String schoolName = ExcelValueParser.requireText(row, "학교명");
				String major = ExcelValueParser.optionalText(row, "전공");
				String degree = ExcelValueParser.requireText(row, "학위");
				LocalDate graduationDate = ExcelValueParser.optionalDate(row, "졸업일");
				String remark = ExcelValueParser.optionalText(row, "메모");

				FreelancerEducationRequest request = new FreelancerEducationRequest(schoolName, major, degree,
						graduationDate, remark);
				ExcelValueParser.validate(validator, request);
				create(freelancerId, request);
			} catch (Exception e) {
				errors.add(new BulkUploadRowError(rowNumber, e.getMessage()));
			}
		}
		return BulkUploadResult.of(rows.size(), errors);
	}
}
