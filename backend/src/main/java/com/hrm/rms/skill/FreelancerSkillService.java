package com.hrm.rms.skill;

import com.hrm.rms.common.exception.ResourceNotFoundException;
import com.hrm.rms.common.excel.ExcelRowReader;
import com.hrm.rms.common.excel.ExcelValueParser;
import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.common.excel.dto.BulkUploadRowError;
import com.hrm.rms.freelancer.FreelancerRepository;
import com.hrm.rms.skill.dto.FreelancerSkillCreateRequest;
import com.hrm.rms.skill.dto.FreelancerSkillResponse;
import com.hrm.rms.skill.dto.FreelancerSkillUpdateRequest;
import jakarta.validation.Validator;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional(readOnly = true)
public class FreelancerSkillService {

	private final FreelancerSkillRepository freelancerSkillRepository;
	private final FreelancerRepository freelancerRepository;
	private final SkillRepository skillRepository;
	private final Validator validator;

	public FreelancerSkillService(FreelancerSkillRepository freelancerSkillRepository,
			FreelancerRepository freelancerRepository, SkillRepository skillRepository, Validator validator) {
		this.freelancerSkillRepository = freelancerSkillRepository;
		this.freelancerRepository = freelancerRepository;
		this.skillRepository = skillRepository;
		this.validator = validator;
	}

	@Transactional
	public FreelancerSkillResponse addSkill(Long freelancerId, FreelancerSkillCreateRequest request) {
		if (freelancerSkillRepository.existsByFreelancerIdAndSkillId(freelancerId, request.skillId())) {
			throw new IllegalStateException("이미 등록된 기술 스택입니다. skillId=" + request.skillId());
		}

		if (!freelancerRepository.existsById(freelancerId)) {
			throw new ResourceNotFoundException("프리랜서를 찾을 수 없습니다. id=" + freelancerId);
		}
		Skill skill = skillRepository.findById(request.skillId())
				.orElseThrow(() -> new ResourceNotFoundException("기술 스택을 찾을 수 없습니다. id=" + request.skillId()));

		FreelancerSkill freelancerSkill = new FreelancerSkill(freelancerId, skill.getId(), request.level(),
				request.experienceMonths());
		return FreelancerSkillResponse.from(freelancerSkillRepository.save(freelancerSkill), skill);
	}

	@Transactional
	public List<FreelancerSkillResponse> addSkills(Long freelancerId, List<FreelancerSkillCreateRequest> requests) {
		List<FreelancerSkillResponse> responses = new ArrayList<>();
		for (FreelancerSkillCreateRequest request : requests) {
			responses.add(addSkill(freelancerId, request));
		}
		return responses;
	}

	@Transactional
	public FreelancerSkillResponse updateLevel(Long freelancerId, Long skillId,
			FreelancerSkillUpdateRequest request) {
		FreelancerSkill freelancerSkill = freelancerSkillRepository
				.findByFreelancerIdAndSkillId(freelancerId, skillId)
				.orElseThrow(() -> new ResourceNotFoundException(
						"등록된 기술 스택을 찾을 수 없습니다. freelancerId=" + freelancerId + ", skillId=" + skillId));
		Skill skill = skillRepository.findById(skillId)
				.orElseThrow(() -> new ResourceNotFoundException("기술 스택을 찾을 수 없습니다. id=" + skillId));

		freelancerSkill.changeLevel(request.level());
		freelancerSkill.changeExperienceMonths(request.experienceMonths());
		return FreelancerSkillResponse.from(freelancerSkill, skill);
	}

	@Transactional
	public void removeSkill(Long freelancerId, Long skillId) {
		FreelancerSkill freelancerSkill = freelancerSkillRepository
				.findByFreelancerIdAndSkillId(freelancerId, skillId)
				.orElseThrow(() -> new ResourceNotFoundException(
						"등록된 기술 스택을 찾을 수 없습니다. freelancerId=" + freelancerId + ", skillId=" + skillId));

		freelancerSkillRepository.delete(freelancerSkill);
	}

	@Transactional
	public BulkUploadResult bulkCreate(Long freelancerId, MultipartFile file) {
		List<Map<String, String>> rows = ExcelRowReader.read(file);
		List<BulkUploadRowError> errors = new ArrayList<>();
		int rowNumber = 1;
		for (Map<String, String> row : rows) {
			rowNumber++;
			try {
				String skillName = ExcelValueParser.requireText(row, "기술명");
				SkillLevel level = parseSkillLevel(ExcelValueParser.requireText(row, "숙련도"));
				Integer experienceMonths = ExcelValueParser.optionalInt(row, "경력개월");

				Skill skill = skillRepository.findByName(skillName)
						.orElseThrow(() -> new IllegalArgumentException("등록되지 않은 기술명입니다: " + skillName));

				FreelancerSkillCreateRequest request = new FreelancerSkillCreateRequest(skill.getId(), level,
						experienceMonths);
				ExcelValueParser.validate(validator, request);
				addSkill(freelancerId, request);
			} catch (Exception e) {
				errors.add(new BulkUploadRowError(rowNumber, e.getMessage()));
			}
		}
		return BulkUploadResult.of(rows.size(), errors);
	}

	private SkillLevel parseSkillLevel(String value) {
		switch (value) {
			case "초급":
				return SkillLevel.BEGINNER;
			case "중급":
				return SkillLevel.INTERMEDIATE;
			case "고급":
				return SkillLevel.ADVANCED;
			default:
				try {
					return SkillLevel.valueOf(value.toUpperCase());
				} catch (IllegalArgumentException e) {
					throw new IllegalArgumentException("'숙련도' 값은 초급/중급/고급 중 하나여야 합니다: " + value);
				}
		}
	}
}
