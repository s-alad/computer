import babel from '@rolldown/plugin-babel'
import stylex from '@stylexjs/unplugin/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  publicDir: `${import.meta.dirname}/packages/ui/public`,
  plugins: [
    stylex({ useCSSLayers: true, unstable_moduleResolution: { type: 'commonJS', rootDir: import.meta.dirname } }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
})
