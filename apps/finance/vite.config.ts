import devServer from '@hono/vite-dev-server'
import { mergeConfig } from 'vite'
import base from '../../vite.config.ts'

export default mergeConfig(base, { plugins: [devServer({ entry: 'src/api.ts', exclude: [/^(?!\/api\/).*/] })] })
