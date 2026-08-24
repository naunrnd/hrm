package com.hrm.rms.freelancer;

import com.hrm.rms.common.dto.PageResponse;
import com.hrm.rms.common.exception.ResourceNotFoundException;
import com.hrm.rms.common.excel.ExcelRowReader;
import com.hrm.rms.common.excel.ExcelSheetWriter;
import com.hrm.rms.common.excel.ExcelValueParser;
import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.common.excel.dto.BulkUploadRowError;
import com.hrm.rms.freelancer.dto.FreelancerCreateRequest;
import com.hrm.rms.freelancer.dto.FreelancerResponse;
import com.hrm.rms.freelancer.dto.FreelancerSearchCondition;
import com.hrm.rms.freelancer.dto.FreelancerUpdateRequest;
import com.hrm.rms.skill.FreelancerSkill;
import com.hrm.rms.skill.FreelancerSkillRepository;
import com.hrm.rms.skill.Skill;
import com.hrm.rms.skill.SkillLevel;
import com.hrm.rms.skill.SkillRepository;
import com.hrm.rms.skill.dto.FreelancerSkillResponse;
import jakarta.validation.Validator;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional(readOnly = true)
public class FreelancerService {

	private final FreelancerRepository freelancerRepository;
	private final FreelancerSkillRepository freelancerSkillRepository;
	private final SkillRepository skillRepository;
	private final Validator validator;

	public FreelancerService(FreelancerRepository freelancerRepository,
			FreelancerSkillRepository freelancerSkillRepository, SkillRepository skillRepository,
			Validator validator) {
		this.freelancerRepository = freelancerRepository;
		this.freelancerSkillRepository = freelancerSkillRepository;
		this.skillRepository = skillRepository;
		this.validator = validator;
	}

	public PageResponse<FreelancerResponse> search(FreelancerSearchCondition condition, Pageable pageable) {
		Page<Freelancer> page = freelancerRepository.findAll(FreelancerSpecification.filter(condition), pageable);

		List<Long> freelancerIds = page.getContent().stream().map(Freelancer::getId).toList();
		Map<Long, List<FreelancerSkillResponse>> skillsByFreelancerId = loadSkillsByFreelancerId(freelancerIds);

		return PageResponse.from(page.map(
				freelancer -> FreelancerResponse.from(freelancer,
						skillsByFreelancerId.getOrDefault(freelancer.getId(), List.of()))));
	}

	public FreelancerResponse getById(Long id) {
		return toResponse(getFreelancer(id));
	}

	// 목록 화면의 엑셀 다운로드 기능. 화면에 적용된 검색 조건을 그대로 받아 페이징 없이 전체를 내려받는다.
	public byte[] exportToExcel(FreelancerSearchCondition condition) {
		List<Freelancer> freelancers = freelancerRepository.findAll(FreelancerSpecification.filter(condition));
		List<Long> freelancerIds = freelancers.stream().map(Freelancer::getId).toList();
		Map<Long, List<FreelancerSkillResponse>> skillsByFreelancerId = loadSkillsByFreelancerId(freelancerIds);

		List<String> headers = List.of("이름", "가용상태", "등록구분", "휴대폰번호", "유선전화번호", "투입가능일",
				"생년월일", "성별", "KOSA등급", "월희망단가", "선호근무지역", "이메일", "최종학위", "협력사",
				"평가코멘트", "기술스택", "메모");

		List<List<String>> rows = freelancers.stream()
				.map(f -> List.of(
						nullToEmpty(f.getName()),
						statusLabel(f.getStatus()),
						registrationTypeLabel(f.getRegistrationType()),
						nullToEmpty(f.getPhone()),
						nullToEmpty(f.getLandlinePhone()),
						dateOrEmpty(f.getAvailableDate()),
						dateOrEmpty(f.getBirthDate()),
						genderLabel(f.getGender()),
						nullToEmpty(f.getKosaGrade()),
						f.getDesiredCost() != null ? String.valueOf(f.getDesiredCost()) : "",
						nullToEmpty(f.getWorkRegion()),
						nullToEmpty(f.getEmail()),
						nullToEmpty(f.getFinalEducation()),
						nullToEmpty(f.getPartnerCompany()),
						nullToEmpty(f.getRatingComment()),
						skillsByFreelancerId.getOrDefault(f.getId(), List.of()).stream()
								.map(s -> s.skillName() + "(" + skillLevelLabel(s.level()) + ")")
								.collect(Collectors.joining(", ")),
						nullToEmpty(f.getRemark())))
				.toList();

		return ExcelSheetWriter.write("프리랜서 목록", headers, rows);
	}

	@Transactional
	public FreelancerResponse update(Long id, FreelancerUpdateRequest request) {
		return applyUpdate(getFreelancer(id), request);
	}

	// ADMIN이 로그인 계정 없이(회원가입을 거치지 않고) 인력 Pool로 직접 등록.
	@Transactional
	public FreelancerResponse create(FreelancerCreateRequest request) {
		// 이름+생년월일+성별이 모두 있으면 동일 인물의 중복 등록으로 간주해 막는다.
		// 셋 중 하나라도 비어 있으면 동일 인물 여부를 판단할 수 없어 중복 체크를 건너뛴다.
		if (request.birthDate() != null && request.gender() != null
				&& freelancerRepository.existsByNameAndBirthDateAndGender(request.name(), request.birthDate(),
						request.gender())) {
			throw new IllegalStateException(
					"이미 등록된 프리랜서입니다(이름/생년월일/성별 중복): " + request.name());
		}

		Freelancer freelancer = new Freelancer(null, request.name(), request.phone(),
				request.availableDate(), request.registrationType());
		freelancer.updateProfile(request.name(), request.phone(), request.landlinePhone(),
				request.status(), request.availableDate(), request.birthDate(),
				request.gender(), request.kosaGrade(), request.desiredCost(), request.workRegion(),
				request.remark(), request.email(), request.finalEducation(), request.partnerCompany());
		freelancer.updateRatingComment(request.ratingComment());
		return toResponse(freelancerRepository.save(freelancer));
	}

	// 로그인한 FREELANCER 본인의 프로필 조회. 회원가입으로 생성된 사용자만 연결된 Freelancer 레코드를 가진다.
	public FreelancerResponse getMyProfile(String email) {
		return toResponse(getFreelancerByUserEmail(email));
	}

	@Transactional
	public FreelancerResponse updateMyProfile(String email, FreelancerUpdateRequest request) {
		return applyUpdate(getFreelancerByUserEmail(email), request);
	}

	private FreelancerResponse applyUpdate(Freelancer freelancer, FreelancerUpdateRequest request) {
		freelancer.updateProfile(request.name(), request.phone(), request.landlinePhone(),
				request.status(), request.availableDate(), request.birthDate(),
				request.gender(), request.kosaGrade(), request.desiredCost(), request.workRegion(),
				request.remark(), request.email(), request.finalEducation(), request.partnerCompany());
		freelancer.changeRegistrationType(request.registrationType());
		freelancer.updateRatingComment(request.ratingComment());
		return toResponse(freelancer);
	}

	private Freelancer getFreelancer(Long id) {
		return freelancerRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("프리랜서를 찾을 수 없습니다. id=" + id));
	}

	private Freelancer getFreelancerByUserEmail(String email) {
		return freelancerRepository.findByUserEmail(email)
				.orElseThrow(() -> new ResourceNotFoundException("연결된 프리랜서 프로필을 찾을 수 없습니다. email=" + email));
	}

	// freelancer_skills는 물리적 FK 없이 freelancer_id/skill_id 값만으로 참조하므로,
	// 표시에 필요한 기술 스택 정보를 직접 조회해 조립한다.
	private FreelancerResponse toResponse(Freelancer freelancer) {
		List<FreelancerSkillResponse> skills =
				loadSkillsByFreelancerId(List.of(freelancer.getId())).getOrDefault(freelancer.getId(), List.of());
		return FreelancerResponse.from(freelancer, skills);
	}

	private Map<Long, List<FreelancerSkillResponse>> loadSkillsByFreelancerId(List<Long> freelancerIds) {
		if (freelancerIds.isEmpty()) {
			return Map.of();
		}

		List<FreelancerSkill> freelancerSkills = freelancerSkillRepository.findByFreelancerIdIn(freelancerIds);
		Set<Long> skillIds = freelancerSkills.stream().map(FreelancerSkill::getSkillId).collect(Collectors.toSet());
		Map<Long, Skill> skillsById = skillRepository.findAllById(skillIds).stream()
				.collect(Collectors.toMap(Skill::getId, s -> s));

		return freelancerSkills.stream()
				.collect(Collectors.groupingBy(FreelancerSkill::getFreelancerId,
						Collectors.mapping(fs -> FreelancerSkillResponse.from(fs, skillsById.get(fs.getSkillId())),
								Collectors.toList())));
	}

	@Transactional
	public BulkUploadResult bulkCreate(MultipartFile file) {
		List<Map<String, String>> rows = ExcelRowReader.read(file);
		List<BulkUploadRowError> errors = new ArrayList<>();
		int rowNumber = 1;
		for (Map<String, String> row : rows) {
			rowNumber++;
			try {
				create(toCreateRequest(row));
			} catch (Exception e) {
				errors.add(new BulkUploadRowError(rowNumber, e.getMessage()));
			}
		}
		return BulkUploadResult.of(rows.size(), errors);
	}

	private FreelancerCreateRequest toCreateRequest(Map<String, String> row) {
		String name = ExcelValueParser.requireText(row, "이름");
		String phone = ExcelValueParser.optionalText(row, "휴대폰번호");
		String landlinePhone = ExcelValueParser.optionalText(row, "유선전화번호");
		FreelancerStatus status = parseStatus(ExcelValueParser.optionalText(row, "가용상태"));
		LocalDate availableDate = ExcelValueParser.optionalDate(row, "투입가능일");
		LocalDate birthDate = ExcelValueParser.optionalDate(row, "생년월일");
		String gender = parseGender(ExcelValueParser.optionalText(row, "성별"));
		String kosaGrade = ExcelValueParser.optionalText(row, "KOSA등급");
		Integer desiredCost = ExcelValueParser.optionalInt(row, "월희망단가");
		String workRegion = ExcelValueParser.optionalText(row, "선호근무지역");
		String remark = ExcelValueParser.optionalText(row, "메모");
		String email = ExcelValueParser.optionalText(row, "이메일");
		String finalEducation = ExcelValueParser.optionalText(row, "최종학위");
		String partnerCompany = ExcelValueParser.optionalText(row, "협력사");
		RegistrationType registrationType = parseRegistrationType(ExcelValueParser.optionalText(row, "등록구분"));
		String ratingComment = ExcelValueParser.optionalText(row, "평가코멘트");

		FreelancerCreateRequest request = new FreelancerCreateRequest(name, phone, landlinePhone, status,
				availableDate, birthDate, gender, kosaGrade, desiredCost, workRegion, remark, email,
				finalEducation, partnerCompany, registrationType, ratingComment);
		ExcelValueParser.validate(validator, request);
		return request;
	}

	// 일괄등록은 로그인 계정이 없는 인력을 대상으로 하므로 값이 없으면 POOL로 간주한다.
	private RegistrationType parseRegistrationType(String value) {
		if (value == null) {
			return RegistrationType.POOL;
		}
		return switch (value) {
			case "인력풀", "인력풀 등록", "POOL" -> RegistrationType.POOL;
			case "회원가입", "MEMBER" -> RegistrationType.MEMBER;
			default -> throw new IllegalArgumentException(
					"'등록구분' 값은 회원가입/인력풀 중 하나여야 합니다: " + value);
		};
	}

	private FreelancerStatus parseStatus(String value) {
		if (value == null) {
			return FreelancerStatus.AVAILABLE;
		}
		return switch (value) {
			case "가용" -> FreelancerStatus.AVAILABLE;
			case "투입중" -> FreelancerStatus.WORKING;
			case "휴식중", "휴식" -> FreelancerStatus.RESTING;
			default -> {
				try {
					yield FreelancerStatus.valueOf(value.toUpperCase());
				} catch (IllegalArgumentException e) {
					throw new IllegalArgumentException(
							"'가용상태' 값은 가용/투입중/휴식중 중 하나여야 합니다: " + value);
				}
			}
		};
	}

	private String parseGender(String value) {
		if (value == null) {
			return null;
		}
		return switch (value) {
			case "남", "M", "m" -> "M";
			case "여", "F", "f" -> "F";
			default -> throw new IllegalArgumentException("'성별' 값은 남/여(M/F) 중 하나여야 합니다: " + value);
		};
	}

	private String statusLabel(FreelancerStatus status) {
		return switch (status) {
			case AVAILABLE -> "가용";
			case WORKING -> "투입중";
			case RESTING -> "휴식중";
		};
	}

	private String registrationTypeLabel(RegistrationType type) {
		return switch (type) {
			case MEMBER -> "회원가입";
			case POOL -> "인력풀";
		};
	}

	private String genderLabel(String gender) {
		if (gender == null) {
			return "";
		}
		return switch (gender) {
			case "M" -> "남";
			case "F" -> "여";
			default -> gender;
		};
	}

	private String skillLevelLabel(SkillLevel level) {
		return switch (level) {
			case BEGINNER -> "초급";
			case INTERMEDIATE -> "중급";
			case ADVANCED -> "고급";
		};
	}

	private String nullToEmpty(String value) {
		return value == null ? "" : value;
	}

	private String dateOrEmpty(LocalDate date) {
		return date == null ? "" : date.toString();
	}
}
