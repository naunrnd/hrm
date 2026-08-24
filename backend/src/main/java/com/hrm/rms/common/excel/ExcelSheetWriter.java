package com.hrm.rms.common.excel;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;

// 목록 화면의 엑셀 다운로드 기능에서 "1행 = 컬럼명" 규칙으로 데이터를 xlsx로 작성한다.
// 업로드 파싱을 담당하는 ExcelRowReader와 대응되는 다운로드용 writer.
public final class ExcelSheetWriter {

	private ExcelSheetWriter() {
	}

	public static byte[] write(String sheetName, List<String> headers, List<List<String>> rows) {
		try (XSSFWorkbook workbook = new XSSFWorkbook()) {
			XSSFSheet sheet = workbook.createSheet(sheetName);

			Row headerRow = sheet.createRow(0);
			for (int col = 0; col < headers.size(); col++) {
				headerRow.createCell(col).setCellValue(headers.get(col));
			}

			for (int r = 0; r < rows.size(); r++) {
				Row row = sheet.createRow(r + 1);
				List<String> values = rows.get(r);
				for (int col = 0; col < values.size(); col++) {
					row.createCell(col).setCellValue(values.get(col) == null ? "" : values.get(col));
				}
			}

			ByteArrayOutputStream out = new ByteArrayOutputStream();
			workbook.write(out);
			return out.toByteArray();
		} catch (IOException e) {
			throw new UncheckedIOException("엑셀 파일 생성에 실패했습니다.", e);
		}
	}
}
