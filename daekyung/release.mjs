/* 실제 도메인에 올릴 묶음 만들기
   SITE_URL=https://도메인/ node release.mjs <출력 폴더>
   (문의 폼 키는 content.mjs의 CONTACT.formKey. WEB3FORMS_KEY=키 를 앞에 붙이면 그 키를 씀. 키가 없으면 견적문의 페이지에서 폼을 빼고 전화·문자·이메일만 안내)
   - 검색 허용: noindex를 빼고 canonical·og 주소를 실제 도메인으로 (404만 그대로 noindex)
   - 맨 아래 '홈페이지 제작 시안입니다' 문구를 뺌
   - sitemap.xml(현장별 페이지까지), robots.txt 추가
   - 작업용 파일(src, build.mjs, release.mjs, README.md)은 넣지 않음
   출력 폴더를 zip으로 묶어 클라우드플레어 Pages에 올리면 됩니다. (Pages는 없는 주소에 404.html을 알아서 보여 줌) */
import { cpSync, rmSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SITE = (process.env.SITE_URL || '').replace(/\/?$/, '/');
const OUT = process.argv[2] && resolve(process.argv[2]);
if (!/^https?:\/\/[^/]+\/$/.test(SITE) || !OUT) { console.error('사용법: SITE_URL=https://도메인/ node release.mjs <출력 폴더>'); process.exit(1); }
if (OUT.startsWith(ROOT)) { console.error('출력 폴더는 시안 폴더 밖에 두세요.'); process.exit(1); }

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true });
execFileSync(process.execPath, [join(ROOT, 'build.mjs')], { env: { ...process.env, SITE_URL: SITE, OUT_DIR: OUT }, stdio: 'inherit' });

/* 404 페이지는 어느 주소에서 보여도 그림과 글꼴이 깨지지 않게 기준 주소를 붙임 */
const nf = join(OUT, '404.html');
writeFileSync(nf, readFileSync(nf, 'utf8').replace('<head>', `<head>\n<base href="${SITE}">`));

const { PROJECTS, CONTACT } = await import('./src/content.mjs');
const pages = ['', 'about/', 'business/', 'projects/', ...PROJECTS.map(p => `projects/${p.id}/`), 'contact/'];
const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(p => `  <url><loc>${SITE}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log(`묶음 완료: ${OUT} (${SITE}) · 페이지 ${pages.length}개 · 문의 폼 ${CONTACT.formKey ? '실제 전송' : '없음(전화·문자·이메일 안내)'}`);
