import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({
  plugins:[vue({template:{transformAssetUrls:false}})],
  server:{port:5173,strictPort:true,proxy:{'/api':{target: process.env.API_TARGET || 'http://127.0.0.1:8000', rewrite:path=>path.replace(/^\/api/,'') }}},
  test:{include:['src/**/*.test.js']}
})

