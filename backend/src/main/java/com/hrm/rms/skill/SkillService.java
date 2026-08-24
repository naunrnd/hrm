package com.hrm.rms.skill;

import com.hrm.rms.common.dto.PageResponse;
import com.hrm.rms.common.exception.ResourceNotFoundException;
import com.hrm.rms.common.excel.ExcelSheetWriter;
import com.hrm.rms.skill.dto.SkillCreateRequest;
import com.hrm.rms.skill.dto.SkillResponse;
import com.hrm.rms.skill.dto.SkillSearchCondition;
import com.hrm.rms.skill.dto.SkillUpdateRequest;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class SkillService {

	private final SkillRepository skillRepository;

	public SkillService(SkillRepository skillRepository) {
		this.skillRepository = skillRepository;
	}

	public List<SkillResponse> findAll() {
		return skillRepository.findAll().stream()
				.map(SkillResponse::from)
				.toList();
	}

	// 기술관리 화면의 페이징+검색 목록 조회. 기술 선택 체크박스 등에서 쓰는 findAll()(전체 목록)과는
	// 별개로, 등록된 기술이 많아진 경우를 위해 이름/분류로 검색하고 페이지 단위로 나눠 조회한다.
	public PageResponse<SkillResponse> search(SkillSearchCondition condition, Pageable pageable) {
		return PageResponse.from(
				skillRepository.findAll(SkillSpecification.filter(condition), pageable).map(SkillResponse::from));
	}

	// 목록 화면의 엑셀 다운로드 기능. 화면에 적용된 검색 조건을 그대로 받아 페이징 없이 전체를
	// 화면과 동일한 순서(분류 내림차순, 이름 오름차순)로 내려받는다.
	public byte[] exportToExcel(SkillSearchCondition condition) {
		Sort sort = Sort.by(Sort.Order.desc("category"), Sort.Order.asc("name"));
		List<Skill> skills = skillRepository.findAll(SkillSpecification.filter(condition), sort);

		List<String> headers = List.of("기술명", "분류");
		List<List<String>> rows = skills.stream()
				.map(s -> List.of(s.getName(), s.getCategory() == null ? "" : s.getCategory()))
				.toList();

		return ExcelSheetWriter.write("기술 목록", headers, rows);
	}

	@Transactional
	public SkillResponse create(SkillCreateRequest request) {
		requireUniqueName(request.name(), null);
		Skill skill = new Skill(request.name(), request.category());
		return SkillResponse.from(skillRepository.save(skill));
	}

	@Transactional
	public SkillResponse update(Long id, SkillUpdateRequest request) {
		Skill skill = getSkill(id);
		requireUniqueName(request.name(), id);
		skill.update(request.name(), request.category());
		return SkillResponse.from(skill);
	}

	private void requireUniqueName(String name, Long excludeId) {
		skillRepository.findByName(name)
				.filter(existing -> excludeId == null || !existing.getId().equals(excludeId))
				.ifPresent(existing -> {
					throw new IllegalStateException("이미 등록된 기술입니다: " + name);
				});
	}

	private Skill getSkill(Long id) {
		return skillRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("기술을 찾을 수 없습니다. id=" + id));
	}
}
