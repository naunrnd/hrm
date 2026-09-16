package com.hrm.rms.freelancer.careerprofile;

import com.hrm.rms.freelancer.FreelancerService;
import com.hrm.rms.freelancer.career.FreelancerCareer;
import com.hrm.rms.freelancer.career.FreelancerCareerRepository;
import com.hrm.rms.freelancer.dto.FreelancerResponse;
import com.hrm.rms.freelancer.education.FreelancerEducation;
import com.hrm.rms.freelancer.education.FreelancerEducationRepository;
import java.awt.geom.Rectangle2D;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.LocalDate;
import java.time.Period;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.apache.poi.xslf.usermodel.XMLSlideShow;
import org.apache.poi.xslf.usermodel.XSLFShape;
import org.apache.poi.xslf.usermodel.XSLFSlide;
import org.apache.poi.xslf.usermodel.XSLFTable;
import org.apache.poi.xslf.usermodel.XSLFTableCell;
import org.apache.poi.xslf.usermodel.XSLFTableRow;
import org.apache.poi.xslf.usermodel.XSLFTextParagraph;
import org.apache.poi.xslf.usermodel.XSLFTextRun;
import org.openxmlformats.schemas.drawingml.x2006.main.CTRegularTextRun;
import org.openxmlformats.schemas.drawingml.x2006.main.CTTextCharacterProperties;
import org.openxmlformats.schemas.drawingml.x2006.main.CTTextParagraph;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

// 프리랜서 상세화면의 "경력소개서 다운로드(핑거양식)" 기능. 고객사(핑거) 제출용 투입인력 이력사항
// PPTX 템플릿(1장짜리 표 2개: 인적사항 표 + 근무경력 표)에 프리랜서 정보를 채워 넣는다.
// 근무경력이 템플릿 표의 행 수(1페이지당 12건)보다 많으면, 템플릿 슬라이드를 통째로 복제해
// 다음 페이지에 이어서 채운다. 1페이지에만 인적사항 표를 두고, 2페이지부터는 인적사항 표를
// 제거한 뒤 근무경력 표를 그 자리(인적사항 표가 있던 위치)로 끌어올려 경력사항만 이어지는
// 형태로 만든다.
// 이 제출 건에 한정된 값(본 사업 담당업무/투입형태/투입기간/자격증/참여율)은 시스템에서 관리하지
// 않는 데이터라 템플릿 원본 그대로 공란으로 둔다.
@Service
public class CareerProfilePptxDocumentService {

	private static final String TEMPLATE_PATH = "templates/career-profile-finger-template.pptx";
	private static final DateTimeFormatter YEAR_MONTH_DOT = DateTimeFormatter.ofPattern("yyyy.MM");
	private static final int CAREER_TABLE_DATA_START_ROW = 2;
	private static final double PERSONAL_INFO_FONT_SIZE = 10.0;
	private static final String PERSONAL_INFO_FONT_FAMILY = "KoPub돋움체 Medium";
	// 샘플 양식의 인적사항 행 높이(약 23pt)는 짧은 샘플 텍스트 기준이라, 실제 데이터(소속/최종학력 등)가
	// 10pt에서 셀 너비를 넘겨 두 줄로 줄바꿈될 때 근무경력 표와 겹친다. 두 줄까지 여유있게 담기도록
	// 행 높이를 늘리고, 근무경력 표는 그만큼 아래로 내려서 배치한다.
	private static final double PERSONAL_INFO_ROW_HEIGHT = 32.0;
	private static final double TABLE_GAP = 20.0;

	private final FreelancerService freelancerService;
	private final FreelancerCareerRepository freelancerCareerRepository;
	private final FreelancerEducationRepository freelancerEducationRepository;

	public CareerProfilePptxDocumentService(FreelancerService freelancerService,
			FreelancerCareerRepository freelancerCareerRepository,
			FreelancerEducationRepository freelancerEducationRepository) {
		this.freelancerService = freelancerService;
		this.freelancerCareerRepository = freelancerCareerRepository;
		this.freelancerEducationRepository = freelancerEducationRepository;
	}

	public String buildFileName(Long id) {
		FreelancerResponse freelancer = freelancerService.getById(id);
		return freelancer.name() + "_경력소개서_핑거양식.pptx";
	}

	public byte[] generate(Long id) {
		FreelancerResponse freelancer = freelancerService.getById(id);
		List<FreelancerCareer> careers =
				freelancerCareerRepository.findByFreelancerIdOrderByStartDateDescCreatedAtDesc(id);
		List<FreelancerEducation> educations = freelancerEducationRepository
				.findByFreelancerIdOrderByCreatedAtDesc(id).stream()
				.sorted(Comparator.comparing(FreelancerEducation::getGraduationDate,
						Comparator.nullsLast(Comparator.reverseOrder())))
				.toList();

		try (InputStream in = new ClassPathResource(TEMPLATE_PATH).getInputStream();
				XMLSlideShow ppt = new XMLSlideShow(in)) {
			XSLFSlide templateSlide = ppt.getSlides().get(0);
			List<XSLFTable> templateTables = findTables(templateSlide);
			XSLFTable infoTableTemplate = templateTables.get(0);
			XSLFTable careerTableTemplate = templateTables.get(1);
			Rectangle2D infoTableAnchor = infoTableTemplate.getAnchor();
			Rectangle2D careerTableAnchor = careerTableTemplate.getAnchor();
			int capacity = careerTableTemplate.getNumberOfRows() - CAREER_TABLE_DATA_START_ROW;
			int pageCount = careers.isEmpty() ? 1 : (int) Math.ceil(careers.size() / (double) capacity);

			for (int page = 0; page < pageCount; page++) {
				int from = page * capacity;
				int to = Math.min(from + capacity, careers.size());
				if (page == 0) {
					fillPersonalInfoTable(infoTableTemplate, freelancer, educations, careers);
					double infoTableHeight = resizeInfoTableRows(infoTableTemplate);
					infoTableTemplate.setAnchor(new Rectangle2D.Double(infoTableAnchor.getX(), infoTableAnchor.getY(),
							infoTableAnchor.getWidth(), infoTableHeight));
					careerTableTemplate.setAnchor(new Rectangle2D.Double(careerTableAnchor.getX(),
							infoTableAnchor.getY() + infoTableHeight + TABLE_GAP,
							careerTableAnchor.getWidth(), careerTableAnchor.getHeight()));
					fillCareerTable(careerTableTemplate, careers.subList(from, to));
					continue;
				}

				// 2페이지부터는 인적사항 표 없이 근무경력 표만, 인적사항 표가 있던 자리부터 이어서 채운다.
				XSLFSlide slide = duplicateSlide(ppt, templateSlide);
				List<XSLFTable> tables = findTables(slide);
				slide.removeShape(tables.get(0));
				XSLFTable careerTable = tables.get(1);
				careerTable.setAnchor(new Rectangle2D.Double(careerTableAnchor.getX(), infoTableAnchor.getY(),
						careerTableAnchor.getWidth(), careerTableAnchor.getHeight()));
				fillCareerTable(careerTable, careers.subList(from, to));
			}

			ByteArrayOutputStream out = new ByteArrayOutputStream();
			ppt.write(out);
			return out.toByteArray();
		} catch (IOException e) {
			throw new UncheckedIOException("경력소개서(핑거양식) 문서를 생성하지 못했습니다.", e);
		}
	}

	// 인적사항 표의 각 행을 두 줄 텍스트까지 담을 수 있는 높이로 키우고, 표 전체 높이(변경 후)를 반환한다.
	private double resizeInfoTableRows(XSLFTable table) {
		for (int r = 0; r < table.getNumberOfRows(); r++) {
			table.setRowHeight(r, PERSONAL_INFO_ROW_HEIGHT);
		}
		return PERSONAL_INFO_ROW_HEIGHT * table.getNumberOfRows();
	}

	private XSLFSlide duplicateSlide(XMLSlideShow ppt, XSLFSlide templateSlide) {
		XSLFSlide newSlide = ppt.createSlide(templateSlide.getSlideLayout());
		newSlide.importContent(templateSlide);
		return newSlide;
	}

	private List<XSLFTable> findTables(XSLFSlide slide) {
		List<XSLFTable> tables = new ArrayList<>();
		for (XSLFShape shape : slide.getShapes()) {
			if (shape instanceof XSLFTable table) {
				tables.add(table);
			}
		}
		return tables;
	}

	// 인적사항 표 (4행 8열, 라벨/값 쌍). 값 글자 크기는 템플릿 원본 크기와 무관하게 10pt로 고정한다.
	private void fillPersonalInfoTable(XSLFTable table, FreelancerResponse freelancer,
			List<FreelancerEducation> educations, List<FreelancerCareer> careers) {
		FreelancerEducation latest = educations.isEmpty() ? null : educations.get(0);

		XSLFTableRow row0 = table.getRows().get(0);
		setCellText(row0.getCells().get(1), freelancer.name(), PERSONAL_INFO_FONT_SIZE);
		setCellText(row0.getCells().get(3), "㈜더나은커뮤니케이션", PERSONAL_INFO_FONT_SIZE);
		setCellText(row0.getCells().get(5), "", PERSONAL_INFO_FONT_SIZE); // 직책: 관리하는 데이터 없음
		setCellText(row0.getCells().get(7), formatAge(freelancer.birthDate()), PERSONAL_INFO_FONT_SIZE);

		XSLFTableRow row1 = table.getRows().get(1);
		setCellText(row1.getCells().get(1), formatEducation(latest), PERSONAL_INFO_FONT_SIZE);
		setCellText(row1.getCells().get(6), formatTotalCareer(careers), PERSONAL_INFO_FONT_SIZE);

		XSLFTableRow row2 = table.getRows().get(2);
		setCellText(row2.getCells().get(1), "", PERSONAL_INFO_FONT_SIZE); // 본 사업 담당업무: 이 건 제출 전용, 관리 데이터 없음
		setCellText(row2.getCells().get(6), "", PERSONAL_INFO_FONT_SIZE); // 투입형태: 이 건 제출 전용, 관리 데이터 없음

		XSLFTableRow row3 = table.getRows().get(3);
		setCellText(row3.getCells().get(1), "", PERSONAL_INFO_FONT_SIZE); // 투입기간: 이 건 제출 전용, 관리 데이터 없음
		setCellText(row3.getCells().get(6), "", PERSONAL_INFO_FONT_SIZE); // 자격증: 관리하는 데이터 없음
		setCellText(row3.getCells().get(7), "", PERSONAL_INFO_FONT_SIZE); // 참여율(%): 이 건 제출 전용, 관리 데이터 없음
	}

	// 근무경력 표 (헤더 2행 + 데이터 N행, 6열: 사업명/참여기간/발주기관/담당업무 및 역할/적용기술/비고)
	// pageCareers는 이미 한 페이지 분량(표의 데이터 행 수 이하)으로 잘라 전달받는다.
	private void fillCareerTable(XSLFTable table, List<FreelancerCareer> pageCareers) {
		int dataRowCount = table.getNumberOfRows() - CAREER_TABLE_DATA_START_ROW;
		for (int i = 0; i < dataRowCount; i++) {
			List<XSLFTableCell> cells = table.getRows().get(CAREER_TABLE_DATA_START_ROW + i).getCells();
			if (i < pageCareers.size()) {
				FreelancerCareer career = pageCareers.get(i);
				setCellText(cells.get(0), nullToEmpty(career.getProjectName()));
				setCellText(cells.get(1), formatPeriodDot(career.getStartDate(), career.getEndDate()));
				setCellText(cells.get(2), nullToEmpty(career.getClientName()));
				setCellText(cells.get(3), nullToEmpty(career.getRole()));
				setCellText(cells.get(4), combineTechnologies(career));
				setCellText(cells.get(5), "");
			} else {
				cells.forEach(cell -> setCellText(cell, ""));
			}
		}
	}

	// 셀의 기존 서식(글꼴/크기 등)을 유지한 채 텍스트만 교체한다. cell.setText()는 새 런을
	// 기본 서식으로 만들어 템플릿보다 글자 크기가 커지므로 사용하지 않는다.
	private void setCellText(XSLFTableCell cell, String text) {
		setCellText(cell, text, null);
	}

	// fontSize가 주어지면 템플릿 서식 대신 해당 크기(pt)로 강제 적용한다.
	private void setCellText(XSLFTableCell cell, String text, Double fontSize) {
		List<XSLFTextParagraph> paragraphs = cell.getTextParagraphs();
		XSLFTextParagraph paragraph;
		if (paragraphs.isEmpty()) {
			paragraph = cell.addNewTextParagraph();
		} else {
			paragraph = paragraphs.get(0);
			for (int i = paragraphs.size() - 1; i >= 1; i--) {
				cell.removeTextParagraph(paragraphs.get(i));
			}
		}
		List<XSLFTextRun> runs = paragraph.getTextRuns();
		XSLFTextRun run;
		if (runs.isEmpty()) {
			run = paragraph.addNewTextRun();
		} else {
			run = runs.get(0);
			for (int i = runs.size() - 1; i >= 1; i--) {
				paragraph.removeTextRun(runs.get(i));
			}
		}
		run.setText(text == null ? "" : text);
		if (fontSize != null) {
			run.setFontSize(fontSize);
			// XSLFTextRun.setFontFamily()는 셀마다 기존 <a:latin>/<a:ea> 서식이 남아 있을 때
			// 값을 덮어쓰지 못하는 경우가 있어(자격증/투입형태 칸이 굴림 28pt·13.5pt로 남는 문제),
			// 기존 latin/ea 엘리먼트를 지우고 새로 만들어 KoPub돋움체 Medium을 확실히 강제한다.
			if (run.getXmlObject() instanceof CTRegularTextRun textRun) {
				CTTextCharacterProperties rPr = textRun.isSetRPr() ? textRun.getRPr() : textRun.addNewRPr();
				forceFont(rPr, fontSize);
			}
			// 값이 빈 문자열이면 런에 표시할 글자가 없어, PowerPoint가 커서/빈 칸 서식으로
			// 런 대신 문단의 endParaRPr(문단 끝 서식)을 보여주는 경우가 있다(투입형태/자격증
			// 칸이 실제 파일에는 10pt로 기록돼 있어도 화면에는 13.5pt·굴림 28pt로 보이는 원인).
			// endParaRPr에도 동일한 서식을 강제해 어느 쪽을 보여주든 결과가 같게 만든다.
			if (paragraph.getXmlObject() instanceof CTTextParagraph ctParagraph) {
				CTTextCharacterProperties endRPr = ctParagraph.isSetEndParaRPr() ? ctParagraph.getEndParaRPr()
						: ctParagraph.addNewEndParaRPr();
				forceFont(endRPr, fontSize);
			}
		}
	}

	// sz(10pt 단위→centipoint)와 latin/ea 글꼴을 강제 지정한다. 기존 latin/ea가 있으면 지우고
	// 새로 만들어야 확실히 덮어써진다(추가만 하면 무시되는 경우가 있었음).
	private void forceFont(CTTextCharacterProperties props, double fontSize) {
		props.setSz((int) (fontSize * 100));
		if (props.isSetLatin()) {
			props.unsetLatin();
		}
		props.addNewLatin().setTypeface(PERSONAL_INFO_FONT_FAMILY);
		if (props.isSetEa()) {
			props.unsetEa();
		}
		props.addNewEa().setTypeface(PERSONAL_INFO_FONT_FAMILY);
	}

	private String formatEducation(FreelancerEducation education) {
		if (education == null) {
			return "";
		}
		String school = nullToEmpty(education.getSchoolName());
		String major = nullToEmpty(education.getMajor());
		String namePart = major.isBlank() ? school : (school + " " + major).trim();
		return namePart + "(" + nullToEmpty(education.getDegree()) + ")";
	}

	private String formatAge(LocalDate birthDate) {
		if (birthDate == null) {
			return "";
		}
		return Period.between(birthDate, LocalDate.now()).getYears() + "세";
	}

	private String formatPeriodDot(LocalDate start, LocalDate end) {
		if (start == null) {
			return "";
		}
		return YEAR_MONTH_DOT.format(start) + " ~ " + (end != null ? YEAR_MONTH_DOT.format(end) : "진행중");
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

	private String combineTechnologies(FreelancerCareer career) {
		List<String> parts = List.of(
				nullToEmpty(career.getLanguage()),
				nullToEmpty(career.getTool()),
				nullToEmpty(career.getFrontendFramework()),
				nullToEmpty(career.getBackendFramework()),
				nullToEmpty(career.getDbms()),
				nullToEmpty(career.getEtcEnvironment()));
		StringBuilder sb = new StringBuilder();
		for (String part : parts) {
			if (!part.isBlank()) {
				if (sb.length() > 0) {
					sb.append(", ");
				}
				sb.append(part);
			}
		}
		return sb.toString();
	}

	private String nullToEmpty(String value) {
		return value == null ? "" : value;
	}
}
