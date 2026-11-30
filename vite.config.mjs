import { defineConfig } from 'vite'
import mockApi from './examples/mock-api.mjs'

export default defineConfig({
  server: { host: '127.0.0.1' },
  // Simulated routes of the remote search for the examples and the comparison page.
  plugins: [mockApi()]
})
