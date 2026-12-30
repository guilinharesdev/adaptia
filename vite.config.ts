import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const isDev = mode === 'development'

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    publicDir: 'public',
    build: {
      outDir: 'dist',
      sourcemap: (env.NEON_SOURCEMAPS ?? env.ADAPTIA_SOURCEMAPS) === '1',
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
            gsap: ['gsap'],
            lucide: ['lucide-react'],
          },
        },
      },
    },
    server: {
      port: 3000,
      proxy: {
        '/api': env.NEON_API_TARGET || env.ADAPTIA_API_TARGET || 'http://127.0.0.1:5000',
      },
      watch: {
        ignored: ['**/node_modules/**', '**/venv_iris/**', '**/.git/**'],
      },
    },
    esbuild: {
      // Use less strict tsconfig for dev to avoid type-checking failures
      tsconfigRaw: isDev
        ? {
            compilerOptions: {
              strict: false,
              skipLibCheck: true,
              noUnusedLocals: false,
              noUnusedParameters: false,
            },
          }
        : undefined,
      logOverride: { 'this-is-undefined-in-esm': 'silent' },
    },
  }
})
