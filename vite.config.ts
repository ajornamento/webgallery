import { defineConfig } from 'vitest/config'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command }) => ({
  // GitHub Pages는 https://<user>.github.io/webgallery/ 서브경로로 서빙되므로
  // 빌드 시에만 base를 바꾼다. dev 서버는 루트에서 그대로 띄운다.
  base: command === 'build' ? '/webgallery/' : '/',
  plugins: [tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
}))
