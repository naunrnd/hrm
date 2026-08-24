package com.hrm.rms.freelancer.career;

import com.hrm.rms.common.exception.ResourceNotFoundException;
import com.hrm.rms.common.excel.ExcelRowReader;
import com.hrm.rms.common.excel.ExcelValueParser;
import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.common.excel.dto.BulkUploadRowError;
import com.hrm.rms.freelancer.FreelancerRepository;
import com.hrm.rms.freelancer.career.dto.FreelancerCareerRequest;
import com.hrm.rms.freelancer.career.dto.FreelancerCareerResponse;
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
public class FreelancerCareerService {

	private final FreelancerCareerRepository freelancerCareerRepository;
	private final FreelancerRepository freelancerRepository;
	private final Validator validator;

	public FreelancerCareerService(FreelancerCareerRepository freelancerCareerRepository,
			FreelancerRepository freelancerRepository, Validator validator) {
		this.freelancerCareerRepository = freelancerCareerRepository;
		this.freelancerRepository = freelancerRepository;
		this.validator = validator;
	}

	public List<FreelancerCareerResponse> listByFreelancer(Long freelancerId) {
		return freelancerCareerRepository.findByFreelancerIdOrderByStartDateDescCreatedAtDesc(freelancerId).stream()
				.map(FreelancerCareerResponse::from)
				.toList();
	}

	@Transactional
	public FreelancerCareerResponse create(Long freelancerId, FreelancerCareerRequest request) {
		if (!freelancerRepository.existsById(freelancerId)) {
			throw new ResourceNotFoundException("프리랜서를 찾을 수 없습니다. id=" + freelancerId);
		}

		FreelancerCareer career = new FreelancerCareer(freelancerId, request.projectName(), request.startDate(),
				request.endDate(), request.clientName(), request.workCompany(), request.role(),
				request.industryType(), request.mainTask(), request.language(), request.dbms(), request.tool(),
				request.frontendFramework(), request.backendFramework(), request.os(), request.etcEnvironment());
		return FreelancerCareerResponse.from(freelancerCareerRepository.save(career));
	}

	@Transactional
	public FreelancerCareerResponse update(Long freelancerId, Long careerId, FreelancerCareerRequest request) {
		FreelancerCareer career = getOwnedCareer(freelancerId, careerId);
		career.update(request.projectName(), request.startDate(), request.endDate(), request.clientName(),
				request.workCompany(), request.role(), request.industryType(), request.mainTask(),
				request.language(), request.dbms(), request.tool(), request.frontendFramework(),
				request.backendFramework(), request.os(), request.etcEnvironment());
		return FreelancerCareerResponse.from(career);
	}

	@Transactional
	public void delete(Long freelancerId, Long careerId) {
		FreelancerCareer career = getOwnedCareer(freelancerId, careerId);
		freelancerCareerRepository.delete(career);
	}

	private FreelancerCareer getOwnedCareer(Long freelancerId, Long careerId) {
		FreelancerCareer career = freelancerCareerRepository.findById(careerId)
				.orElseThrow(() -> new ResourceNotFoundException("경력 정보를 찾을 수 없습니다. id=" + careerId));

		if (!career.getFreelancerId().equals(freelancerId)) {
			throw new ResourceNotFoundException("경력 정보를 찾을 수 없습니다. id=" + careerId);
		}
		return career;
	}

	@Transactional
	public BulkUploadResult bulkCreate(Long freelancerId, MultipartFile file) {
		List<Map<String, String>> rows = ExcelRowReader.read(file);
		List<BulkUploadRowError> errors = new ArrayList<>();
		int rowNumber = 1;
		for (Map<String, String> row : rows) {
			rowNumber++;
			try {
				String projectName = ExcelValueParser.requireText(row, "프로젝트명");
				LocalDate startDate = ExcelValueParser.optionalDate(row, "시작일");
				if (startDate == null) {
					throw new IllegalArgumentException("'시작일' 값은 필수입니다.");
				}
				LocalDate endDate = ExcelValueParser.optionalDate(row, "종료일");
				String clientName = ExcelValueParser.optionalText(row, "고객사");
				String workCompany = ExcelValueParser.optionalText(row, "근무회사");
				String role = ExcelValueParser.optionalText(row, "역할");
				String industryType = ExcelValueParser.optionalText(row, "산업분야");
				String mainTask = ExcelValueParser.optionalText(row, "주요업무");
				String language = ExcelValueParser.optionalText(row, "언어");
				String dbms = ExcelValueParser.optionalText(row, "DBMS");
				String tool = ExcelValueParser.optionalText(row, "TOOL");
				String frontendFramework = ExcelValueParser.optionalText(row, "FE Framework");
				String backendFramework = ExcelValueParser.optionalText(row, "BE Framework");
				String os = ExcelValueParser.optionalText(row, "OS");
				String etcEnvironment = ExcelValueParser.optionalText(row, "기타");

				FreelancerCareerRequest request = new FreelancerCareerRequest(projectName, startDate, endDate,
						clientName, workCompany, role, industryType, mainTask, language, dbms, tool,
						frontendFramework, backendFramework, os, etcEnvironment);
				ExcelValueParser.validate(validator, request);
				create(freelancerId, request);
			} catch (Exception e) {
				errors.add(new BulkUploadRowError(rowNumber, e.getMessage()));
			}
		}
		return BulkUploadResult.of(rows.size(), errors);
	}
}
