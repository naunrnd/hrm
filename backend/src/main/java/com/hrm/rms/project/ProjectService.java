package com.hrm.rms.project;

import com.hrm.rms.common.dto.PageResponse;
import com.hrm.rms.common.exception.ResourceNotFoundException;
import com.hrm.rms.common.excel.ExcelRowReader;
import com.hrm.rms.common.excel.ExcelSheetWriter;
import com.hrm.rms.common.excel.ExcelValueParser;
import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.common.excel.dto.BulkUploadRowError;
import com.hrm.rms.contract.Contract;
import com.hrm.rms.contract.ContractRepository;
import com.hrm.rms.freelancer.Freelancer;
import com.hrm.rms.freelancer.FreelancerRepository;
import com.hrm.rms.project.dto.ProjectCreateRequest;
import com.hrm.rms.project.dto.ProjectResponse;
import com.hrm.rms.project.dto.ProjectUpdateRequest;
import jakarta.validation.Validator;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional(readOnly = true)
public class ProjectService {

	private static final String ADMIN_AUTHORITY = "ROLE_ADMIN";

	private final ProjectRepository projectRepository;
	private final ContractRepository contractRepository;
	private final FreelancerRepository freelancerRepository;
	private final Validator validator;

	public ProjectService(ProjectRepository projectRepository, ContractRepository contractRepository,
			FreelancerRepository freelancerRepository, Validator validator) {
		this.projectRepository = projectRepository;
		this.contractRepository = contractRepository;
		this.freelancerRepository = freelancerRepository;
		this.validator = validator;
	}

	// ADMIN은 전체 프로젝트를 조회한다. FREELANCER는 아직 지원하지 않은 진행중/종료
	// 프로젝트까지 전부 노출할 필요가 없으므로, "모집중" 프로젝트와 본인이 이미 지원한
	// 프로젝트만 조회되도록 제한한다. 지원 이력이 없어도(빈 결과라도) 정상적으로
	// 빈 페이지를 반환해야 하며 예외가 발생해서는 안 된다.
	public PageResponse<ProjectResponse> findAll(String title, Pageable pageable, Authentication authentication) {
		if (isAdmin(authentication)) {
			Page<Project> page = (title == null || title.isBlank())
					? projectRepository.findAll(pageable)
					: projectRepository.findByTitleContainingIgnoreCase(title, pageable);
			return PageResponse.from(page.map(ProjectResponse::from));
		}

		Set<Long> appliedProjectIds = appliedProjectIds(authentication.getName());
		Page<Project> page = projectRepository.findAll(
				ProjectSpecification.filter(title, true, appliedProjectIds), pageable);
		return PageResponse.from(page.map(ProjectResponse::from));
	}

	private boolean isAdmin(Authentication authentication) {
		return authentication.getAuthorities().stream()
				.anyMatch(authority -> authority.getAuthority().equals(ADMIN_AUTHORITY));
	}

	private Set<Long> appliedProjectIds(String email) {
		return freelancerRepository.findByUserEmail(email)
				.map(Freelancer::getId)
				.map(contractRepository::findByFreelancerId)
				.map(contracts -> contracts.stream()
						.map(Contract::getProjectId)
						.collect(Collectors.toSet()))
				.orElseGet(Set::of);
	}

	public ProjectResponse findById(Long id) {
		return ProjectResponse.from(getProject(id));
	}

	// 목록 화면의 엑셀 다운로드 기능. ADMIN 전용 엔드포인트이므로 FREELANCER 노출 제한 없이
	// title 조건에 맞는 전체 프로젝트를 페이징 없이 내려받는다.
	public byte[] exportToExcel(String title) {
		List<Project> projects = (title == null || title.isBlank())
				? projectRepository.findAll()
				: projectRepository.findByTitleContainingIgnoreCase(title, Pageable.unpaged()).getContent();

		List<String> headers = List.of("제목", "발주처", "산업군", "역할", "담당업무", "내용",
				"시작일", "종료일", "예산", "필요인원수", "상태");

		List<List<String>> rows = projects.stream()
				.map(p -> List.of(
						nullToEmpty(p.getTitle()),
						nullToEmpty(p.getClientName()),
						nullToEmpty(p.getIndustryType()),
						nullToEmpty(p.getRole()),
						nullToEmpty(p.getMainTask()),
						nullToEmpty(p.getDescription()),
						dateOrEmpty(p.getStartDate()),
						dateOrEmpty(p.getEndDate()),
						p.getBudget() != null ? p.getBudget().toPlainString() : "",
						p.getRequiredHeadcount() != null ? String.valueOf(p.getRequiredHeadcount()) : "",
						statusLabel(p.getStatus())))
				.toList();

		return ExcelSheetWriter.write("프로젝트 목록", headers, rows);
	}

	private String statusLabel(ProjectStatus status) {
		return switch (status) {
			case RECRUITING -> "모집중";
			case IN_PROGRESS -> "진행중";
			case COMPLETED -> "종료";
		};
	}

	private String nullToEmpty(String value) {
		return value == null ? "" : value;
	}

	private String dateOrEmpty(LocalDate date) {
		return date == null ? "" : date.toString();
	}

	@Transactional
	public ProjectResponse create(ProjectCreateRequest request) {
		Project project = new Project(request.title(), request.description(), request.startDate(),
				request.endDate(), request.budget(), request.requiredHeadcount(), request.clientName(),
				request.industryType(), request.role(), request.mainTask());
		return ProjectResponse.from(projectRepository.save(project));
	}

	@Transactional
	public ProjectResponse update(Long id, ProjectUpdateRequest request) {
		Project project = getProject(id);
		project.update(request.title(), request.description(), request.startDate(), request.endDate(),
				request.budget(), request.requiredHeadcount(), request.clientName(), request.industryType(),
				request.role(), request.mainTask());
		return ProjectResponse.from(project);
	}

	@Transactional
	public ProjectResponse changeStatus(Long id, ProjectStatus status) {
		Project project = getProject(id);
		project.changeStatus(status);
		return ProjectResponse.from(project);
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

	private ProjectCreateRequest toCreateRequest(Map<String, String> row) {
		String title = ExcelValueParser.requireText(row, "제목");
		String clientName = ExcelValueParser.requireText(row, "발주처");
		String role = ExcelValueParser.requireText(row, "역할");
		String description = ExcelValueParser.optionalText(row, "내용");
		String industryType = ExcelValueParser.optionalText(row, "산업군");
		String mainTask = ExcelValueParser.optionalText(row, "담당업무");
		LocalDate startDate = ExcelValueParser.optionalDate(row, "시작일");
		LocalDate endDate = ExcelValueParser.optionalDate(row, "종료일");
		BigDecimal budget = ExcelValueParser.optionalDecimal(row, "예산");
		Integer requiredHeadcount = ExcelValueParser.optionalInt(row, "필요인원수");

		ProjectCreateRequest request = new ProjectCreateRequest(title, description, startDate, endDate, budget,
				requiredHeadcount, clientName, industryType, role, mainTask);
		ExcelValueParser.validate(validator, request);
		return request;
	}

	private Project getProject(Long id) {
		return projectRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("프로젝트를 찾을 수 없습니다. id=" + id));
	}
}
