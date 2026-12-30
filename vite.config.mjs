import { newsAPI } from './server/vite-news.js';
import {designSystemCSS} from './src/design-system.mjs';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {readFileSync} from 'node:fs';
const headers=Object.fromEntries(JSON.parse(readFileSync(new URL('./vercel.json',import.meta.url),'utf8')).headers[0].headers.map(({key,value})=>[key,value.replace('; upgrade-insecure-requests','')]));

export default defineConfig({
  publicDir:'public',
  css:{postcss:{plugins:[designSystemCSS()]}},
  preview:{headers},
  plugins:[
    newsAPI(),
    VitePWA({
      strategies:'injectManifest',
      srcDir:'src',
      filename:'sw.js',
      injectRegister:false,
      registerType:'prompt',
      manifest:false,
      injectManifest:{
        globPatterns:['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        globIgnores:['**/screenshot-*.png','assets/reading.*.{js,css}','assets/news.*.{js,css}','assets/watch.*.js','assets/rich-details.*.js'],
        maximumFileSizeToCacheInBytes:4*1024*1024
      }
    })
  ],
  build:{
    manifest:true,
    outDir:'dist',
    cssTarget:['chrome123','safari17.5','firefox120'],
    emptyOutDir:true,
    sourcemap:false,
    rolldownOptions:{
      output:{
        // Group static controller imports without pulling optional pages into startup.
        // Keep welcome/theme and IndexedDB independent so storage can open in parallel.
        codeSplitting:{groups:[
          {name:'early',test:/preload-helper|\/src\/(?:config|core\/browser-theme|modules\/(?:safe-html|avatar))\.js$/,priority:2},
          {name:'repository',test:/\/src\/core\/browser-storage\.js$/,priority:1},
          {name:'controller',test:/\/src\/app\.js$/}
        ]},
        entryFileNames:'assets/[name].[hash].js',
        chunkFileNames:'assets/[name].[hash].js',
        assetFileNames:'assets/[name].[hash][extname]'
      }
    }
  }
});
