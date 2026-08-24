package com.hrm.rms.common.excel.dto;

import java.util.List;

public record BulkUploadResult(
		int totalRows,
		int successCount,
		int failCount,
		List<BulkUploadRowError> errors
) {
	public static BulkUploadResult of(int totalRows, List<BulkUploadRowError> errors) {
		return new BulkUploadResult(totalRows, totalRows - errors.size(), errors.size(), errors);
	}
}
