package com.hrm.rms.common.excel;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

// 엑셀 일괄등록 서비스들이 공통으로 사용하는 셀 값 파싱/검증 헬퍼.
public final class ExcelValueParser {

	private ExcelValueParser() {
	}

	public static String requireText(Map<String, String> row, String column) {
		String value = optionalText(row, column);
		if (value == null) {
			throw new IllegalArgumentException("'" + column + "' 값은 필수입니다.");
		}
		return value;
	}

	public static String optionalText(Map<String, String> row, String column) {
		String value = row.get(column);
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}

	public static LocalDate optionalDate(Map<String, String> row, String column) {
		String value = optionalText(row, column);
		if (value == null) {
			return null;
		}
		try {
			return LocalDate.parse(value);
		} catch (DateTimeParseException e) {
			throw new IllegalArgumentException("'" + column + "' 값은 YYYY-MM-DD 형식의 날짜여야 합니다: " + value);
		}
	}

	public static BigDecimal optionalDecimal(Map<String, String> row, String column) {
		String value = optionalText(row, column);
		if (value == null) {
			return null;
		}
		try {
			return new BigDecimal(value.replace(",", ""));
		} catch (NumberFormatException e) {
			throw new IllegalArgumentException("'" + column + "' 값은 숫자여야 합니다: " + value);
		}
	}

	public static BigDecimal requireDecimal(Map<String, String> row, String column) {
		BigDecimal value = optionalDecimal(row, column);
		if (value == null) {
			throw new IllegalArgumentException("'" + column + "' 값은 필수입니다.");
		}
		return value;
	}

	public static Integer optionalInt(Map<String, String> row, String column) {
		String value = optionalText(row, column);
		if (value == null) {
			return null;
		}
		try {
			return Integer.parseInt(value.replace(",", ""));
		} catch (NumberFormatException e) {
			throw new IllegalArgumentException("'" + column + "' 값은 정수여야 합니다: " + value);
		}
	}

	public static <T> void validate(Validator validator, T request) {
		Set<ConstraintViolation<T>> violations = validator.validate(request);
		if (!violations.isEmpty()) {
			String message = violations.stream()
					.map(ConstraintViolation::getMessage)
					.collect(Collectors.joining(", "));
			throw new IllegalArgumentException(message);
		}
	}

	// name(예: 프로젝트명/프리랜서명)과 정확히 일치하는 항목을 items에서 찾는다.
	// 동명이인/동명 프로젝트가 있으면 특정할 수 없다는 오류를 던진다.
	public static <T> T findExactlyOneByName(List<T> items, Function<T, String> nameExtractor, String name,
			String label) {
		List<T> matches = items.stream()
				.filter(item -> name.equals(nameExtractor.apply(item)))
				.collect(Collectors.toList());
		if (matches.isEmpty()) {
			throw new IllegalArgumentException(label + "을(를) 찾을 수 없습니다: " + name);
		}
		if (matches.size() > 1) {
			throw new IllegalArgumentException(
					label + " '" + name + "'에 해당하는 항목이 여러 건 있어 특정할 수 없습니다.");
		}
		return matches.get(0);
	}
}
