package com.hrm.rms.common.excel;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.apache.poi.EmptyFileException;
import org.apache.poi.UnsupportedFileFormatException;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.web.multipart.MultipartFile;

// 엑셀 일괄등록 업로드 파일의 첫 번째 시트를 "1행 = 컬럼명" 규칙으로 파싱한다.
// 컬럼 순서는 무관하며, 각 서비스가 컬럼명으로 값을 찾아 사용한다.
public final class ExcelRowReader {

	private ExcelRowReader() {
	}

	public static List<Map<String, String>> read(MultipartFile file) {
		try (InputStream inputStream = file.getInputStream(); Workbook workbook = WorkbookFactory.create(inputStream)) {
			Sheet sheet = workbook.getSheetAt(0);
			DataFormatter formatter = new DataFormatter();

			Row headerRow = sheet.getRow(sheet.getFirstRowNum());
			if (headerRow == null) {
				throw new IllegalArgumentException("엑셀 파일에 컬럼명 행이 없습니다.");
			}

			int columnCount = headerRow.getLastCellNum();
			if (columnCount < 0) {
				columnCount = 0;
			}
			List<String> headers = new ArrayList<>();
			for (int col = 0; col < columnCount; col++) {
				headers.add(cellToString(headerRow.getCell(col), formatter));
			}

			List<Map<String, String>> rows = new ArrayList<>();
			for (int rowIndex = headerRow.getRowNum() + 1; rowIndex <= sheet.getLastRowNum(); rowIndex++) {
				Row row = sheet.getRow(rowIndex);
				if (row == null || isBlankRow(row, formatter)) {
					continue;
				}
				Map<String, String> values = new LinkedHashMap<>();
				for (int col = 0; col < headers.size(); col++) {
					String header = headers.get(col);
					if (header.isEmpty()) {
						continue;
					}
					values.put(header, cellToString(row.getCell(col), formatter));
				}
				rows.add(values);
			}
			return rows;
		} catch (IOException e) {
			throw new IllegalArgumentException("엑셀 파일을 읽을 수 없습니다: " + e.getMessage());
		} catch (EmptyFileException | UnsupportedFileFormatException e) {
			throw new IllegalArgumentException("지원하지 않는 파일 형식입니다. .xlsx 엑셀 파일을 업로드해주세요.");
		}
	}

	private static boolean isBlankRow(Row row, DataFormatter formatter) {
		short lastCol = row.getLastCellNum();
		for (int col = 0; col < lastCol; col++) {
			if (!cellToString(row.getCell(col), formatter).isEmpty()) {
				return false;
			}
		}
		return true;
	}

	private static String cellToString(Cell cell, DataFormatter formatter) {
		if (cell == null) {
			return "";
		}
		if (cell.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell)) {
			return cell.getLocalDateTimeCellValue().toLocalDate().toString();
		}
		return formatter.formatCellValue(cell).trim();
	}
}
