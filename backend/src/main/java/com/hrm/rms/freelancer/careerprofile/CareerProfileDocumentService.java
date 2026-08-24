package com.hrm.rms.freelancer.careerprofile;

import com.hrm.rms.freelancer.FreelancerService;
import com.hrm.rms.freelancer.career.FreelancerCareer;
import com.hrm.rms.freelancer.career.FreelancerCareerRepository;
import com.hrm.rms.freelancer.dto.FreelancerResponse;
import com.hrm.rms.freelancer.education.FreelancerEducation;
import com.hrm.rms.freelancer.education.FreelancerEducationRepository;
import com.hrm.rms.skill.SkillLevel;
import com.hrm.rms.skill.dto.FreelancerSkillResponse;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.LocalDate;
import java.time.Period;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFRun;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.apache.poi.xwpf.usermodel.XWPFTableCell;
import org.apache.poi.xwpf.usermodel.XWPFTableRow;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.CTRow;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

// 프리랜서 상세화면의 "경력소개서 다운로드" 기능. 당사 사내양식(경력소개서) 워드 템플릿에
// 프리랜서 상세화면에 표시되는 정보를 채워 넣는다. 평가(FreelancerEval, ratingGrade/ratingComment)는
// 대외비 성격이라 문서 내용에 포함하지 않는다.
@Service
public class CareerProfileDocumentService {

	private static final String TEMPLATE_PATH = "templates/career-profile-template.docx";
	private static final DateTimeFormatter YEAR_MONTH = DateTimeFormatter.ofPattern("yyyy-MM");

	private final FreelancerService freelancerService;
	private final FreelancerCareerRepository freelancerCareerRepository;
	private final FreelancerEducationRepository freelancerEducationRepository;

	public CareerProfileDocumentService(FreelancerService freelancerService,
			FreelancerCareerRepository freelancerCareerRepository,
			FreelancerEducationRepository freelancerEducationRepository) {
		this.freelancerService = freelancerService;
		this.freelancerCareerRepository = freelancerCareerRepository;
		this.freelancerEducationRepository = freelancerEducationRepository;
	}

	public String buildFileName(Long id) {
		FreelancerResponse freelancer = freelancerService.getById(id);
		return freelancer.name() + "_경력소개서.docx";
	}

	public byte[] generate(Long id) {
		FreelancerResponse freelancer = freelancerService.getById(id);
		List<FreelancerCareer> careers =
				freelancerCareerRepository.findByFreelancerIdOrderByStartDateDescCreatedAtDesc(id);
		// 학력은 최신 학력이 2.인적사항 표의 위쪽 행에 오도록 졸업일 내림차순으로 다시 정렬한다.
		List<FreelancerEducation> educations = freelancerEducationRepository
				.findByFreelancerIdOrderByCreatedAtDesc(id).stream()
				.sorted(Comparator.comparing(FreelancerEducation::getGraduationDate,
						Comparator.nullsLast(Comparator.reverseOrder())))
				.toList();

		try (InputStream in = new ClassPathResource(TEMPLATE_PATH).getInputStream();
				XWPFDocument document = new XWPFDocument(in)) {
			List<XWPFTable> tables = document.getTables();
			fillAffiliationTable(tables.get(0), freelancer);
			fillPersonalInfoTable(tables.get(1), freelancer, educations, careers);
			fillCompanyCareerTable(tables.get(2), careers);
			fillSkillTable(tables.get(3), freelancer.skills());
			fillProjectCareerTable(tables.get(4), careers);

			ByteArrayOutputStream out = new ByteArrayOutputStream();
			document.write(out);
			return out.toByteArray();
		} catch (IOException e) {
			throw new UncheckedIOException("경력소개서 문서를 생성하지 못했습니다.", e);
		}
	}

	// 1.소속사
	private void fillAffiliationTable(XWPFTable table, FreelancerResponse freelancer) {
		XWPFTableRow row0 = table.getRow(0);
		setCellText(row0.getTableCells().get(1), "㈜더나은커뮤니케이션");
		setCellText(row0.getTableCells().get(3), ""); // 부서: 관리하는 데이터 없음
		setCellText(row0.getTableCells().get(5), ""); // 직위: 관리하는 데이터 없음

		XWPFTableRow row1 = table.getRow(1);
		setCellText(row1.getTableCells().get(1), freelancer.name());
		setCellText(row1.getTableCells().get(3), formatDate(freelancer.birthDate()));
		setCellText(row1.getTableCells().get(5), genderLabel(freelancer.gender()));
	}

	// 2.인적사항
	private void fillPersonalInfoTable(XWPFTable table, FreelancerResponse freelancer,
			List<FreelancerEducation> educations, List<FreelancerCareer> careers) {
		FreelancerEducation latest = educations.isEmpty() ? null : educations.get(0);
		FreelancerEducation second = educations.size() > 1 ? educations.get(1) : null;

		XWPFTableRow row0 = table.getRow(0);
		setCellText(row0.getTableCells().get(1), latest != null ? latest.getDegree() : "");
		setCellText(row0.getTableCells().get(3), latest != null ? nullToEmpty(latest.getMajor()) : "");
		setCellText(row0.getTableCells().get(5), latest != null ? formatYearMonth(latest.getGraduationDate()) : "");

		XWPFTableRow row1 = table.getRow(1);
		setCellText(row1.getTableCells().get(1), second != null ? second.getDegree() : "");
		setCellText(row1.getTableCells().get(3), second != null ? nullToEmpty(second.getMajor()) : "");
		setCellText(row1.getTableCells().get(5),
				second != null && second.getGraduationDate() != null
						? String.valueOf(second.getGraduationDate().getYear())
						: "");

		String highSchool = educations.stream()
				.filter(e -> "고졸".equals(e.getDegree()))
				.map(FreelancerEducation::getSchoolName)
				.findFirst()
				.orElse("");

		XWPFTableRow row2 = table.getRow(2);
		setCellText(row2.getTableCells().get(1), highSchool);
		setCellText(row2.getTableCells().get(3), ""); // 병역사항: 관리하는 데이터 없음
		setCellText(row2.getTableCells().get(5), formatTotalCareer(careers));

		XWPFTableRow row3 = table.getRow(3);
		setCellText(row3.getTableCells().get(1), ""); // 자격증: 관리하는 데이터 없음
		setCellText(row3.getTableCells().get(3), nullToEmpty(freelancer.kosaGrade()));
	}

	// 3.회사경력(최근 회사순으로) - 외부 프로젝트 경력의 근무회사 기준
	private void fillCompanyCareerTable(XWPFTable table, List<FreelancerCareer> careers) {
		int dataStart = 1;
		ensureRowCount(table, dataStart, careers.size());
		int dataRowCount = table.getRows().size() - dataStart;
		for (int i = 0; i < dataRowCount; i++) {
			List<XWPFTableCell> cells = table.getRow(dataStart + i).getTableCells();
			if (i < careers.size()) {
				FreelancerCareer career = careers.get(i);
				setCellText(cells.get(0), nullToEmpty(career.getWorkCompany()));
				setCellText(cells.get(1), formatPeriod(career.getStartDate(), career.getEndDate()));
				setCellText(cells.get(2), nullToEmpty(career.getRole()));
				setCellText(cells.get(3), nullToEmpty(career.getMainTask()));
			} else {
				cells.forEach(cell -> setCellText(cell, ""));
			}
		}
	}

	// 4.교육사항 및 보유기술 - 교육과정 이수 이력은 관리하지 않아 보유기술 부분만 채운다.
	private void fillSkillTable(XWPFTable table, List<FreelancerSkillResponse> skills) {
		int dataStart = 1;
		ensureRowCount(table, dataStart, skills.size());
		int dataRowCount = table.getRows().size() - dataStart;
		for (int i = 0; i < dataRowCount; i++) {
			List<XWPFTableCell> cells = table.getRow(dataStart + i).getTableCells();
			setCellText(cells.get(0), "");
			setCellText(cells.get(1), "");
			setCellText(cells.get(2), "");
			setCellText(cells.get(3), "");
			if (i < skills.size()) {
				FreelancerSkillResponse skill = skills.get(i);
				setCellText(cells.get(4), nullToEmpty(skill.skillName()));
				setCellText(cells.get(5), skillLevelLabel(skill.level()));
			} else {
				setCellText(cells.get(4), "");
				setCellText(cells.get(5), "");
			}
		}
	}

	// 5.개발경력(최근 개발 경력 순으로)
	private void fillProjectCareerTable(XWPFTable table, List<FreelancerCareer> careers) {
		int dataStart = 2;
		ensureRowCount(table, dataStart, careers.size());
		int dataRowCount = table.getRows().size() - dataStart;
		for (int i = 0; i < dataRowCount; i++) {
			List<XWPFTableCell> cells = table.getRow(dataStart + i).getTableCells();
			if (i < careers.size()) {
				FreelancerCareer career = careers.get(i);
				setCellText(cells.get(0), nullToEmpty(career.getProjectName()));
				setCellText(cells.get(1), formatPeriod(career.getStartDate(), career.getEndDate()));
				setCellText(cells.get(2), nullToEmpty(career.getClientName()));
				setCellText(cells.get(3), nullToEmpty(career.getRole()));
				setCellText(cells.get(4), nullToEmpty(career.getLanguage()));
				setCellText(cells.get(5), nullToEmpty(career.getTool()));
				setCellText(cells.get(6), combineFrameworks(career.getFrontendFramework(), career.getBackendFramework()));
				setCellText(cells.get(7), nullToEmpty(career.getDbms()));
				setCellText(cells.get(8), nullToEmpty(career.getEtcEnvironment()));
			} else {
				cells.forEach(cell -> setCellText(cell, ""));
			}
		}
	}

	// 템플릿에 미리 만들어진 데이터 행 수가 부족하면, 마지막 행의 서식(테두리/열너비)을 그대로
	// 복제해 필요한 만큼 행을 추가한다.
	private void ensureRowCount(XWPFTable table, int dataStartIndex, int requiredCount) {
		int available = table.getRows().size() - dataStartIndex;
		if (available >= requiredCount) {
			return;
		}
		int templateRowIndex = table.getRows().size() - 1;
		for (int i = available; i < requiredCount; i++) {
			appendClonedRow(table, templateRowIndex);
		}
	}

	private XWPFTableRow appendClonedRow(XWPFTable table, int templateRowIndex) {
		XWPFTableRow templateRow = table.getRow(templateRowIndex);
		XWPFTableRow newRow = new XWPFTableRow((CTRow) templateRow.getCtRow().copy(), table);
		table.addRow(newRow);
		return newRow;
	}

	// 셀의 기존 서식(글꼴/정렬 등)을 유지한 채 텍스트만 교체한다.
	private void setCellText(XWPFTableCell cell, String text) {
		XWPFParagraph paragraph = cell.getParagraphs().isEmpty() ? cell.addParagraph() : cell.getParagraphs().get(0);
		XWPFRun run;
		if (paragraph.getRuns().isEmpty()) {
			run = paragraph.createRun();
		} else {
			run = paragraph.getRuns().get(0);
			for (int i = paragraph.getRuns().size() - 1; i >= 1; i--) {
				paragraph.removeRun(i);
			}
		}
		run.setText(text == null ? "" : text, 0);
	}

	private String formatPeriod(LocalDate start, LocalDate end) {
		if (start == null) {
			return "";
		}
		return start + " ~ " + (end != null ? end.toString() : "진행중");
	}

	private String formatDate(LocalDate date) {
		return date == null ? "" : date.toString();
	}

	private String formatYearMonth(LocalDate date) {
		return date == null ? "" : YEAR_MONTH.format(date);
	}

	private String formatTotalCareer(List<FreelancerCareer> careers) {
		if (careers.isEmpty()) {
			return "";
		}
		LocalDate earliestStart = careers.stream()
				.map(FreelancerCareer::getStartDate)
				.min(Comparator.naturalOrder())
				.orElse(null);
		if (earliestStart == null) {
			return "";
		}
		LocalDate latestEnd = careers.stream()
				.map(career -> career.getEndDate() != null ? career.getEndDate() : LocalDate.now())
				.max(Comparator.naturalOrder())
				.orElse(LocalDate.now());

		Period period = Period.between(earliestStart, latestEnd);
		StringBuilder sb = new StringBuilder();
		if (period.getYears() > 0) {
			sb.append(period.getYears()).append("년 ");
		}
		if (period.getMonths() > 0) {
			sb.append(period.getMonths()).append("개월");
		}
		String result = sb.toString().trim();
		return result.isEmpty() ? "1개월 미만" : result;
	}

	private String combineFrameworks(String frontendFramework, String backendFramework) {
		boolean hasFrontend = frontendFramework != null && !frontendFramework.isBlank();
		boolean hasBackend = backendFramework != null && !backendFramework.isBlank();
		if (hasFrontend && hasBackend) {
			return frontendFramework + " / " + backendFramework;
		}
		if (hasFrontend) {
			return frontendFramework;
		}
		if (hasBackend) {
			return backendFramework;
		}
		return "";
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
}
