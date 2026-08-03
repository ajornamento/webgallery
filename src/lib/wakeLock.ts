export async function acquireWakeLock(): Promise<WakeLockSentinel | null> {
  if (!('wakeLock' in navigator)) return null
  try {
    return await navigator.wakeLock.request('screen')
  } catch (error) {
    console.warn('화면 켜짐 유지(Wake Lock)를 요청하지 못했습니다.', error)
    return null
  }
}

export async function releaseWakeLock(sentinel: WakeLockSentinel | null): Promise<void> {
  if (!sentinel) return
  try {
    await sentinel.release()
  } catch (error) {
    console.warn('Wake Lock 해제 중 오류가 발생했습니다.', error)
  }
}
