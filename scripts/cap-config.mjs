// Membuat capacitor.config.json. APK memuat situs Cloudflare Pages-mu, jadi /api/* tetap jalan.
import { writeFileSync } from 'node:fs';
const url = (process.env.APP_URL || '').replace(/\/+$/, '');
if (!/^https:\/\/.+/.test(url)) { console.error('APP_URL belum diisi. Contoh: https://nova-tools.pages.dev'); process.exit(1); }
writeFileSync('capacitor.config.json', JSON.stringify({
  appId: 'com.novatools.app', appName: 'NovaTools', webDir: 'dist',
  server: { url, androidScheme: 'https' },
  android: { allowMixedContent: false },
}, null, 2));
console.log('capacitor.config.json -> ' + url);
