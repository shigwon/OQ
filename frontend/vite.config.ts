import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  envDir: '../', // 상위 디렉토리(프로젝트 루트)의 .env 파일 사용
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/outfit-api': {
        target: 'http://j13c202a.p.ssafy.io:5000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/outfit-api/, ''),
      }
    }
  }
})
