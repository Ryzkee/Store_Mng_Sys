import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: '/shiroe_Store_Sys/', // Use relative paths instead of absolute
  plugins: [
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
  ],
  preview: {
    host: '0.0.0.0', // Allow access from network
    port: 4173,
  },
  server: {
    host: '0.0.0.0', // Allow access from network during dev
    port: 5173,
  },
})