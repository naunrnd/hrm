export interface BulkUploadRowError {
  rowNumber: number
  message: string
}

export interface BulkUploadResult {
  totalRows: number
  successCount: number
  failCount: number
  errors: BulkUploadRowError[]
}
