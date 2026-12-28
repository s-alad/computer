import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import stylexPlugin from '@stylexjs/unplugin/vite'
import { defineConfig } from 'vite'

const stylex = stylexPlugin as unknown as typeof stylexPlugin.default

export default defineConfig({
  plugins: [
    stylex({ useCSSLayers: true, unstable_moduleResolution: { type: 'commonJS', rootDir: '../..' } }),
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
})
