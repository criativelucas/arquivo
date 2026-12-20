import { defineConfig } from 'vite';
import { htmlLista } from './src/lista.js';

export default defineConfig({
  base: './',
  // cssTarget: sem isso o CSS sai com sintaxe de @media que iPhones antigos ignoram
  build: { chunkSizeWarningLimit: 800, cssTarget: ['safari13'] },
  plugins: [{
    name: 'lista-no-html',
    transformIndexHtml: html => html.replace('<!--LISTA-->', htmlLista()),
  }],
});
