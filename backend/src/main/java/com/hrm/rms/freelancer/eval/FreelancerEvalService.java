package com.hrm.rms.freelancer.eval;

import com.hrm.rms.common.exception.ResourceNotFoundException;
import com.hrm.rms.common.excel.ExcelRowReader;
import com.hrm.rms.common.excel.ExcelValueParser;
import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.common.excel.dto.BulkUploadRowError;
import com.hrm.rms.freelancer.FreelancerRepository;
import com.hrm.rms.freelancer.eval.dto.FreelancerEvalRequest;
import com.hrm.rms.freelancer.eval.dto.FreelancerEvalResponse;
import com.hrm.rms.project.Project;
import com.hrm.rms.project.ProjectRepository;
import com.hrm.rms.user.Role;
import com.hrm.rms.user.User;
import com.hrm.rms.user.UserRepository;
import jakarta.validation.Validator;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional(readOnly = true)
public class FreelancerEvalService {

	private final FreelancerEvalRepository freelancerEvalRepository;
	private final FreelancerRepository freelancerRepository;
	private final ProjectRepository projectRepository;
	private final UserRepository userRepository;
	private final Validator validator;

	public FreelancerEvalService(FreelancerEvalRepository freelancerEvalRepository,
			FreelancerRepository freelancerRepository, ProjectRepository projectRepository,
			UserRepository userRepository, Validator validator) {
		this.freelancerEvalRepository = freelancerEvalRepository;
		this.freelancerRepository = freelancerRepository;
		this.projectRepository = projectRepository;
		this.userRepository = userRepository;
		this.validator = validator;
	}

	public List<FreelancerEvalResponse> listByFreelancer(Long freelancerId) {
		List<FreelancerEval> evals = freelancerEvalRepository.findByFreelancerIdOrderByCreatedAtDesc(freelancerId);

		Set<Long> projectIds = evals.stream().map(FreelancerEval::getProjectId)
				.filter(Objects::nonNull).collect(Collectors.toSet());
		Set<Long> evaluatorIds = evals.stream().map(FreelancerEval::getEvaluatorId).collect(Collectors.toSet());
		Map<Long, String> projectTitles = projectRepository.findAllById(projectIds).stream()
				.collect(Collectors.toMap(Project::getId, Project::getTitle));
		Map<Long, String> evaluatorEmails = userRepository.findAllById(evaluatorIds).stream()
				.collect(Collectors.toMap(User::getId, User::getEmail));

		return evals.stream()
				.map(eval -> FreelancerEvalResponse.from(eval,
						eval.getProjectId() != null ? projectTitles.get(eval.getProjectId()) : null,
						evaluatorEmails.get(eval.getEvaluatorId())))
				.toList();
	}

	@Transactional
	public FreelancerEvalResponse create(Long freelancerId, FreelancerEvalRequest request, String evaluatorEmail) {
		if (!freelancerRepository.existsById(freelancerId)) {
			throw new ResourceNotFoundException("프리랜서를 찾을 수 없습니다. id=" + freelancerId);
		}
		Project project = resolveProject(request.projectId());
		User evaluator = resolveEvaluator(evaluatorEmail);

		FreelancerEval eval = new FreelancerEval(freelancerId, project != null ? project.getId() : null,
				request.evalTitle(), evaluator.getId(), request.techScore(), request.attitudeScore(),
				request.evalComment());
		FreelancerEval saved = freelancerEvalRepository.save(eval);
		return FreelancerEvalResponse.from(saved, project != null ? project.getTitle() : null,
				evaluator.getEmail());
	}

	@Transactional
	public FreelancerEvalResponse update(Long freelancerId, Long evalId, FreelancerEvalRequest request,
			String evaluatorEmail) {
		FreelancerEval eval = getOwnedEval(freelancerId, evalId);
		Project project = resolveProject(request.projectId());
		User evaluator = resolveEvaluator(evaluatorEmail);

		eval.update(project != null ? project.getId() : null, request.evalTitle(), evaluator.getId(),
				request.techScore(), request.attitudeScore(), request.evalComment());
		return FreelancerEvalResponse.from(eval, project != null ? project.getTitle() : null,
				evaluator.getEmail());
	}

	@Transactional
	public void delete(Long freelancerId, Long evalId) {
		FreelancerEval eval = getOwnedEval(freelancerId, evalId);
		freelancerEvalRepository.delete(eval);
	}

	private Project resolveProject(Long projectId) {
		if (projectId == null) {
			return null;
		}
		return projectRepository.findById(projectId)
				.orElseThrow(() -> new ResourceNotFoundException("프로젝트를 찾을 수 없습니다. id=" + projectId));
	}

	private User resolveEvaluator(String evaluatorEmail) {
		User evaluator = userRepository.findByEmail(evaluatorEmail)
				.orElseThrow(() -> new ResourceNotFoundException("평가자를 찾을 수 없습니다. email=" + evaluatorEmail));
		if (evaluator.getRole() != Role.ADMIN) {
			throw new IllegalArgumentException("평가자는 관리자(ADMIN)만 지정할 수 있습니다. email=" + evaluatorEmail);
		}
		return evaluator;
	}

	private FreelancerEval getOwnedEval(Long freelancerId, Long evalId) {
		FreelancerEval eval = freelancerEvalRepository.findById(evalId)
				.orElseThrow(() -> new ResourceNotFoundException("평가를 찾을 수 없습니다. id=" + evalId));

		if (!eval.getFreelancerId().equals(freelancerId)) {
			throw new ResourceNotFoundException("평가를 찾을 수 없습니다. id=" + evalId);
		}
		return eval;
	}

	@Transactional
	public BulkUploadResult bulkCreate(Long freelancerId, MultipartFile file, String evaluatorEmail) {
		List<Map<String, String>> rows = ExcelRowReader.read(file);
		List<Project> allProjects = projectRepository.findAll();
		List<BulkUploadRowError> errors = new ArrayList<>();
		int rowNumber = 1;
		for (Map<String, String> row : rows) {
			rowNumber++;
			try {
				String evalTitle = ExcelValueParser.requireText(row, "평가제목");
				String projectName = ExcelValueParser.optionalText(row, "관련프로젝트명");
				Integer techScore = ExcelValueParser.optionalInt(row, "기술점수");
				Integer attitudeScore = ExcelValueParser.optionalInt(row, "태도점수");
				String evalComment = ExcelValueParser.optionalText(row, "평가의견");

				Long projectId = null;
				if (projectName != null) {
					projectId = ExcelValueParser
							.findExactlyOneByName(allProjects, Project::getTitle, projectName, "프로젝트")
							.getId();
				}

				FreelancerEvalRequest request = new FreelancerEvalRequest(projectId, evalTitle, techScore,
						attitudeScore, evalComment);
				ExcelValueParser.validate(validator, request);
				create(freelancerId, request, evaluatorEmail);
			} catch (Exception e) {
				errors.add(new BulkUploadRowError(rowNumber, e.getMessage()));
			}
		}
		return BulkUploadResult.of(rows.size(), errors);
	}
}
