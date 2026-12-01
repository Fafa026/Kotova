import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import tailwindcss from '@tailwindcss/vite'

const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1]
const repositoryOwner = process.env.GITHUB_REPOSITORY_OWNER
const isUserPagesRepository = repositoryName && repositoryOwner
  ? repositoryName.toLowerCase() === `${repositoryOwner.toLowerCase()}.github.io`
  : false

export default defineConfig({
  base: repositoryName && !isUserPagesRepository ? `/${repositoryName}/` : '/',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/tests/setup.ts',
  },
})
