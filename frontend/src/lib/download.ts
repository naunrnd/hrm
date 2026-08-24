// Blob 응답을 파일로 저장하는 공통 헬퍼. 브라우저 다운로드 API(a[download])를 이용해
// 별도 서버 왕복 없이 클라이언트에서 즉시 저장한다.
export function saveBlobAsFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
