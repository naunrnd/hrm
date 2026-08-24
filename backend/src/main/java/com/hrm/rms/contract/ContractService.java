package com.hrm.rms.contract;

import com.hrm.rms.common.dto.PageResponse;
import com.hrm.rms.common.exception.ResourceNotFoundException;
import com.hrm.rms.common.excel.ExcelRowReader;
import com.hrm.rms.common.excel.ExcelSheetWriter;
import com.hrm.rms.common.excel.ExcelValueParser;
import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.common.excel.dto.BulkUploadRowError;
import com.hrm.rms.contract.dto.ContractCreateRequest;
import com.hrm.rms.contract.dto.ContractResponse;
import com.hrm.rms.contract.dto.ContractUpdateRequest;
import com.hrm.rms.freelancer.Freelancer;
import com.hrm.rms.freelancer.FreelancerRepository;
import com.hrm.rms.freelancer.FreelancerStatus;
import com.hrm.rms.project.Project;
import com.hrm.rms.project.ProjectRepository;
import com.hrm.rms.project.ProjectStatus;
import jakarta.validation.Validator;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional(readOnly = true)
public class ContractService {

	private static final Set<ContractStatus> FINALIZED_STATUSES =
			Set.of(ContractStatus.SIGNED, ContractStatus.REJECTED);

	private final ContractRepository contractRepository;
	private final ProjectRepository projectRepository;
	private final FreelancerRepository freelancerRepository;
	private final Validator validator;

	public ContractService(ContractRepository contractRepository, ProjectRepository projectRepository,
			FreelancerRepository freelancerRepository, Validator validator) {
		this.contractRepository = contractRepository;
		this.projectRepository = projectRepository;
		this.freelancerRepository = freelancerRepository;
		this.validator = validator;
	}

	public PageResponse<ContractResponse> findAll(String freelancerName, String projectTitle, Pageable pageable) {
		Page<Contract> page = contractRepository
				.findAll(ContractSpecification.filter(freelancerName, projectTitle), pageable);
		return PageResponse.from(page.map(toResponseMapper(page.getContent())));
	}

	public ContractResponse findById(Long contractId) {
		return toResponse(getContract(contractId));
	}

	// 목록 화면의 엑셀 다운로드 기능. 화면에 적용된 검색 조건을 그대로 받아 페이징 없이 전체를 내려받는다.
	public byte[] exportToExcel(String freelancerName, String projectTitle) {
		List<Contract> contracts = contractRepository.findAll(ContractSpecification.filter(freelancerName, projectTitle));
		Function<Contract, ContractResponse> toResponse = toResponseMapper(contracts);

		List<String> headers = List.of("프로젝트명", "프리랜서명", "계약금액", "시작일", "종료일", "계약상태", "정산상태");

		List<List<String>> rows = contracts.stream()
				.map(toResponse)
				.map(c -> List.of(
						nullToEmpty(c.projectTitle()),
						nullToEmpty(c.freelancerName()),
						c.totalAmount() != null ? c.totalAmount().toPlainString() : "",
						dateOrEmpty(c.startDate()),
						dateOrEmpty(c.endDate()),
						statusLabel(c.status()),
						settlementStatusLabel(c.settlementStatus())))
				.toList();

		return ExcelSheetWriter.write("계약 목록", headers, rows);
	}

	// 프로젝트에 지원한(계약 제안된) 프리랜서 목록. ADMIN이 프로젝트별 지원자를 확인할 때 사용한다.
	public List<ContractResponse> findByProject(Long projectId) {
		List<Contract> contracts = contractRepository.findByProjectId(projectId);
		return contracts.stream().map(toResponseMapper(contracts)).toList();
	}

	// FREELANCER 본인이 모집중인 프로젝트에 지원한다. 금액/기간은 아직 협의되지 않았으므로
	// 0원/미정으로 시작하고, 이후 ADMIN이 인터뷰를 거쳐 updateDetails로 실제 계약 내용을 채운다.
	@Transactional
	public ContractResponse apply(Long projectId, String freelancerEmail) {
		Project project = projectRepository.findById(projectId)
				.orElseThrow(() -> new ResourceNotFoundException("프로젝트를 찾을 수 없습니다. id=" + projectId));
		if (project.getStatus() != ProjectStatus.RECRUITING) {
			throw new IllegalStateException("모집중인 프로젝트에만 지원할 수 있습니다. 현재 상태=" + project.getStatus());
		}

		Freelancer freelancer = freelancerRepository.findByUserEmail(freelancerEmail)
				.orElseThrow(() -> new ResourceNotFoundException("연결된 프리랜서 프로필을 찾을 수 없습니다. email=" + freelancerEmail));

		if (contractRepository.existsByProjectIdAndFreelancerId(projectId, freelancer.getId())) {
			throw new IllegalStateException("이미 지원한 프로젝트입니다.");
		}

		Contract contract = new Contract(project.getId(), freelancer.getId(), BigDecimal.ZERO, null, null,
				ContractStatus.APPLIED);
		return ContractResponse.from(contractRepository.save(contract), project.getTitle(), freelancer.getName());
	}

	// 로그인한 FREELANCER 본인의 계약 내역만 조회한다.
	public List<ContractResponse> myContracts(String email) {
		Freelancer freelancer = freelancerRepository.findByUserEmail(email)
				.orElseThrow(() -> new ResourceNotFoundException("연결된 프리랜서 프로필을 찾을 수 없습니다. email=" + email));
		List<Contract> contracts = contractRepository.findByFreelancerIdOrderByCreatedAtDesc(freelancer.getId());
		return contracts.stream().map(toResponseMapper(contracts)).toList();
	}

	@Transactional
	public ContractResponse createContract(ContractCreateRequest request) {
		Project project = projectRepository.findById(request.projectId())
				.orElseThrow(() -> new ResourceNotFoundException("프로젝트를 찾을 수 없습니다. id=" + request.projectId()));
		Freelancer freelancer = freelancerRepository.findById(request.freelancerId())
				.orElseThrow(() -> new ResourceNotFoundException("프리랜서를 찾을 수 없습니다. id=" + request.freelancerId()));

		Contract contract = new Contract(project.getId(), freelancer.getId(), request.totalAmount(),
				request.startDate(), request.endDate());
		return ContractResponse.from(contractRepository.save(contract), project.getTitle(), freelancer.getName());
	}

	@Transactional
	public ContractResponse updateStatus(Long contractId, ContractStatus newStatus) {
		Contract contract = getContract(contractId);

		if (FINALIZED_STATUSES.contains(contract.getStatus())) {
			throw new IllegalStateException(
					"이미 종료된 계약의 상태는 변경할 수 없습니다. 현재 상태=" + contract.getStatus());
		}

		contract.changeStatus(newStatus);
		if (newStatus == ContractStatus.SIGNED) {
			Freelancer freelancer = freelancerRepository.findById(contract.getFreelancerId())
					.orElseThrow(() -> new ResourceNotFoundException(
							"프리랜서를 찾을 수 없습니다. id=" + contract.getFreelancerId()));
			freelancer.changeStatus(FreelancerStatus.WORKING);
		}

		return toResponse(contract);
	}

	@Transactional
	public ContractResponse updateDetails(Long contractId, ContractUpdateRequest request) {
		Contract contract = getContract(contractId);

		if (FINALIZED_STATUSES.contains(contract.getStatus())) {
			throw new IllegalStateException(
					"이미 종료된 계약의 내용은 수정할 수 없습니다. 현재 상태=" + contract.getStatus());
		}

		contract.updateDetails(request.totalAmount(), request.startDate(), request.endDate());
		return toResponse(contract);
	}

	private Contract getContract(Long contractId) {
		return contractRepository.findById(contractId)
				.orElseThrow(() -> new ResourceNotFoundException("계약을 찾을 수 없습니다. id=" + contractId));
	}

	// contracts는 projects/freelancers와 물리적 FK로 연관관계를 맺지 않으므로, 표시에
	// 필요한 프로젝트명/프리랜서명을 직접 조회해 조립한다.
	private ContractResponse toResponse(Contract contract) {
		return toResponseMapper(List.of(contract)).apply(contract);
	}

	private Function<Contract, ContractResponse> toResponseMapper(List<Contract> contracts) {
		Set<Long> projectIds = contracts.stream().map(Contract::getProjectId).collect(Collectors.toSet());
		Set<Long> freelancerIds = contracts.stream().map(Contract::getFreelancerId).collect(Collectors.toSet());

		Map<Long, String> projectTitles = projectRepository.findAllById(projectIds).stream()
				.collect(Collectors.toMap(Project::getId, Project::getTitle));
		Map<Long, String> freelancerNames = freelancerRepository.findAllById(freelancerIds).stream()
				.collect(Collectors.toMap(Freelancer::getId, Freelancer::getName));

		return contract -> ContractResponse.from(contract, projectTitles.get(contract.getProjectId()),
				freelancerNames.get(contract.getFreelancerId()));
	}

	private String statusLabel(ContractStatus status) {
		return switch (status) {
			case APPLIED -> "지원";
			case PROPOSED -> "제안";
			case INTERVIEW -> "인터뷰";
			case SIGNED -> "계약완료";
			case REJECTED -> "반려";
		};
	}

	private String settlementStatusLabel(SettlementStatus status) {
		return switch (status) {
			case PENDING -> "정산대기";
			case IN_PROGRESS -> "정산중";
			case COMPLETED -> "정산완료";
		};
	}

	private String nullToEmpty(String value) {
		return value == null ? "" : value;
	}

	private String dateOrEmpty(LocalDate date) {
		return date == null ? "" : date.toString();
	}

	@Transactional
	public BulkUploadResult bulkCreate(MultipartFile file) {
		List<Map<String, String>> rows = ExcelRowReader.read(file);
		List<Project> allProjects = projectRepository.findAll();
		List<Freelancer> allFreelancers = freelancerRepository.findAll();
		List<BulkUploadRowError> errors = new ArrayList<>();
		int rowNumber = 1;
		for (Map<String, String> row : rows) {
			rowNumber++;
			try {
				String projectName = ExcelValueParser.requireText(row, "프로젝트명");
				String freelancerName = ExcelValueParser.requireText(row, "프리랜서명");
				BigDecimal totalAmount = ExcelValueParser.requireDecimal(row, "계약금액");
				LocalDate startDate = ExcelValueParser.optionalDate(row, "시작일");
				LocalDate endDate = ExcelValueParser.optionalDate(row, "종료일");

				Project project = ExcelValueParser.findExactlyOneByName(allProjects, Project::getTitle,
						projectName, "프로젝트");
				Freelancer freelancer = ExcelValueParser.findExactlyOneByName(allFreelancers, Freelancer::getName,
						freelancerName, "프리랜서");

				ContractCreateRequest request = new ContractCreateRequest(project.getId(), freelancer.getId(),
						totalAmount, startDate, endDate);
				ExcelValueParser.validate(validator, request);
				createContract(request);
			} catch (Exception e) {
				errors.add(new BulkUploadRowError(rowNumber, e.getMessage()));
			}
		}
		return BulkUploadResult.of(rows.size(), errors);
	}
}
