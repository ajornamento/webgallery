export function getDriveApiKey(): string {
  const key = import.meta.env.VITE_GOOGLE_API_KEY
  if (!key) {
    throw new Error('VITE_GOOGLE_API_KEY가 설정되지 않았습니다. .env.local을 확인하세요.')
  }
  return key
}
