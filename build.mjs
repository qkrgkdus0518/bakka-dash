// 바카캔디 블로그 대시보드 자동 빌드 (GitHub Actions에서 실행)
import fs from 'node:fs/promises';

const B = 'peppermintwithcandy';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const H = { headers: { Referer: 'https://m.blog.naver.com/' + B, 'User-Agent': UA, 'Accept-Language': 'ko-KR,ko;q=0.9' } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const kst = ms => new Date(ms + 9 * 36e5).toISOString().slice(0, 10);
const dAdd = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const TODAY = kst(Date.now());
const NOW = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 16).replace('T', ' ');
const PW = process.env.DASH_PW;
if (!PW) throw new Error('DASH_PW secret이 없어요');

async function get(url, as = 'json', opt = H) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url, opt); if (r.ok) return as === 'json' ? await r.json() : await r.text(); console.log('HTTP', r.status, url); }
    catch (e) { console.log('ERR', e.message, url); }
    await sleep(2000 * (i + 1));
  }
  throw new Error('불러오기 실패: ' + url);
}

const hist = JSON.parse(await fs.readFile('history.json', 'utf8').catch(() => '{}'));
hist.visitors ??= {}; hist.ranks ??= {}; hist.kw ??= {}; hist.subs ??= {};

// 1) 블로그 정보
const info = (await get(`https://m.blog.naver.com/api/blogs/${B}`)).result;
hist.subs[TODAY] = info.subscriberCount;

// 2) 글 목록
const items = [];
for (let p = 1; p <= 30; p++) {
  const j = await get(`https://m.blog.naver.com/api/blogs/${B}/post-list?categoryNo=0&itemCount=30&page=${p}`);
  const its = j.result?.items || [];
  items.push(...its);
  if (its.length < 30) break;
  await sleep(300);
}
if (!items.length) throw new Error('글 목록이 비어 있어요');
const posts = items.map(i => ({ no: String(i.logNo), title: i.titleWithInspectMessage, date: kst(i.addDate), cat: i.categoryName, s: i.sympathyCnt, c: i.commentCnt, thumb: i.thumbnailCount || 0, place: i.placeName || '', url: `https://blog.naver.com/${B}/${i.logNo}` }));

// 3) 방문자 (최근 5일 → 기록에 누적)
let today = null;
try {
  const xml = await get(`https://blog.naver.com/NVisitorgp4Ajax.naver?blogId=${B}`, 'text');
  for (const m of xml.matchAll(/id="(\d{8})"\s+cnt="(\d+)"/g)) {
    const d = `${m[1].slice(0, 4)}-${m[1].slice(4, 6)}-${m[1].slice(6)}`;
    if (d < TODAY) hist.visitors[d] = +m[2]; else if (d === TODAY) today = { date: d, cnt: +m[2] };
  }
} catch (e) { console.log('방문자 수집 실패', e.message); }

// 4) 검색 노출 순위 (하루 한 번, 최근 180일 글)
const STOP = new Set(['추천', '후기', '솔직후기', '리뷰', '방문', '직접', '내돈내산', '정리', '소개', '방법', '먹어봤어요', '다녀왔어요', '추천해요', '알려드릴게요']);
const autoKw = p => p.place || p.title.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w && !STOP.has(w)).slice(0, 3).join(' ');
async function ranks(q) {
  const t = await get('https://search.naver.com/search.naver?ssc=tab.blog.all&sm=tab_jum&query=' + encodeURIComponent(q), 'text', { headers: { 'User-Agent': UA, 'Accept-Language': 'ko-KR,ko;q=0.9' } });
  return [...new Set([...t.matchAll(/https?:\/\/(?:m\.)?blog\.naver\.com\/([A-Za-z0-9_-]+)\/(\d{9,})/g)].map(m => m[1] + '/' + m[2]))];
}
const rankTargets = posts.filter(p => p.date >= dAdd(TODAY, -180));
if (hist.rankedAt !== TODAY || process.env.FORCE_RANK === '1') {
  let ok = 0, blocked = 0;
  for (const p of rankTargets) {
    const kw = hist.kw[p.no] || (hist.kw[p.no] = autoKw(p));
    if (!kw) continue;
    try {
      const a = await ranks(kw); await sleep(700);
      const b = await ranks(p.title); await sleep(700);
      if (!a.length && !b.length) { blocked++; continue; }
      const me = B + '/' + p.no;
      const i1 = a.indexOf(me), io = a.findIndex(x => x.startsWith(B + '/') && x !== me), i2 = b.indexOf(me);
      hist.ranks[p.no] = { kw, kwRank: i1 >= 0 ? i1 + 1 : null, titleRank: i2 >= 0 ? i2 + 1 : null, otherRank: io >= 0 ? io + 1 : null, at: TODAY };
      ok++;
    } catch (e) { blocked++; }
  }
  console.log(`순위 확인: 성공 ${ok}, 실패 ${blocked}`);
  if (ok) hist.rankedAt = TODAY;
}

// 5) 데이터 묶기
const DATA = {
  checkedAt: TODAY, updatedAt: NOW, rankedAt: hist.rankedAt || null,
  blog: { id: B, name: info.blogName, nick: info.nickName, subscribers: info.subscriberCount, totalVisitors: info.totalVisitorCount, profile: info.profileImagePath },
  visitors: Object.entries(hist.visitors).sort().map(([date, cnt]) => ({ date, cnt })),
  today, subsHist: hist.subs,
  posts: posts.map(p => { const r = hist.ranks[p.no]; const o = { no: p.no, title: p.title, date: p.date, cat: p.cat, s: p.s, c: p.c, thumb: p.thumb, url: p.url }; if (r && p.date >= dAdd(TODAY, -180)) Object.assign(o, { kw: r.kw, kwRank: r.kwRank, titleRank: r.titleRank, otherRank: r.otherRank }); return o; }),
};

// 6) 암호화해서 index.html 만들기
const app = (await fs.readFile('app.js', 'utf8')).replace('__DATA__', () => JSON.stringify(DATA));
const te = new TextEncoder();
const b64 = u => Buffer.from(u).toString('base64');
const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), it = 200000;
const base = await crypto.subtle.importKey('raw', te.encode(PW), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(app));
const shell = await fs.readFile('shell.html', 'utf8');
await fs.mkdir('dist', { recursive: true });
await fs.writeFile('dist/index.html', shell.replace('__ENC__', () => JSON.stringify({ it, salt: b64(salt), iv: b64(iv), ct: b64(ct) })));
await fs.writeFile('history.json', JSON.stringify(hist, null, 1));
console.log(`완료: 글 ${posts.length}개, 방문자 기록 ${DATA.visitors.length}일, 오늘 ${today ? today.cnt : '-'}명, 구독자 ${info.subscriberCount}`);
