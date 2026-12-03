import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#1b2a41' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#1b2a41' } },
  },
  images: ['public/logo.svg'],
})
