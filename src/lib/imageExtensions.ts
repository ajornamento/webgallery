// heic은 SPEC.md 3-1절에서 브라우저 미지원/변환 필요 여부가 TODO로 남아있어 제외한다.
const SUPPORTED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'bmp'] as const

export function isSupportedImageFile(file: { name: string }): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase()
  return ext !== undefined && (SUPPORTED_IMAGE_EXTENSIONS as readonly string[]).includes(ext)
}
