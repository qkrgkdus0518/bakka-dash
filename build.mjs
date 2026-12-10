// 바카캔디 블로그 대시보드 자동 빌드 (GitHub Actions에서 실행)
import fs from 'node:fs/promises';

const B = 'peppermintwithcandy';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const H = { headers: { Referer: 'https://m.blog.naver.com/' + B, 'User-Agent': UA, 'Accept-Language': 'ko-KR,ko;q=0.9' } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const kstD = ms => new Date(ms + 9 * 36e5);
const kst = ms => kstD(ms).toISOString().slice(0, 10);
const dAdd = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const dDiff = (a, b) => Math.round((new Date(a + 'T00:00:00Z') - new Date(b + 'T00:00:00Z')) / 864e5);
const TODAY = kst(Date.now());
const NOW = kstD(Date.now()).toISOString().slice(0, 16).replace('T', ' ');
const PW = process.env.DASH_PW;
if (!PW) throw new Error('DASH_PW secret이 없어요');
const WINDOW = 180;      // 순위 확인 대상: 최근 180일 글
const RH_KEEP = 90;      // 글별 순위 기록 보관 개수
const WARN = [];         // 일부 수집 실패 경고 (사이트 배너 + GitHub 실패 메일)

async function get(url, as = 'json', opt = H) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url, opt); if (r.ok) return as === 'json' ? await r.json() : await r.text(); console.log('HTTP', r.status, url); }
    catch (e) { console.log('ERR', e.message, url); }
    await sleep(2000 * (i + 1));
  }
  throw new Error('불러오기 실패: ' + url);
}

const hist = JSON.parse(await fs.readFile('history.json', 'utf8').catch(() => '{}'));
for (const k of ['visitors', 'ranks', 'kw', 'kwSrc', 'subs', 'tags', 'tagAt', 'rh', 'seoDaily']) hist[k] ??= {};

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
const posts = items.map(i => { const d = kstD(i.addDate); return { no: String(i.logNo), title: i.titleWithInspectMessage, date: d.toISOString().slice(0, 10), h: d.getUTCHours(), cat: i.categoryName, s: i.sympathyCnt, c: i.commentCnt, thumb: i.thumbnailCount || 0, place: i.placeName || '', url: `https://blog.naver.com/${B}/${i.logNo}` }; });

// 3) 방문자 (최근 5일 → 기록에 누적)
let today = null;
try {
  const xml = await get(`https://blog.naver.com/NVisitorgp4Ajax.naver?blogId=${B}`, 'text');
  for (const m of xml.matchAll(/id="(\d{8})"\s+cnt="(\d+)"/g)) {
    const d = `${m[1].slice(0, 4)}-${m[1].slice(4, 6)}-${m[1].slice(6)}`;
    if (d < TODAY) hist.visitors[d] = +m[2]; else if (d === TODAY) today = { date: d, cnt: +m[2] };
  }
} catch (e) { console.log('방문자 수집 실패', e.message); }
if (!hist.visitors[dAdd(TODAY, -1)]) WARN.push('방문자 수를 가져오지 못했어요');

// 4) 태그 (최근 3일 글은 매일 새로, 나머지는 저장된 값 사용)
const targets = posts.filter(p => dDiff(TODAY, p.date) <= WINDOW);
let tagFetched = 0, tagFail = 0;
for (const p of targets) {
  const fresh = dDiff(TODAY, p.date) <= 3;
  if (hist.tags[p.no] && !(fresh && hist.tagAt[p.no] !== TODAY)) continue;
  try {
    const t = await get(`https://blog.naver.com/PostView.naver?blogId=${B}&logNo=${p.no}&redirect=Dlog&widgetTypeCall=true&directAccess=false`, 'text');
    // 본문에 넣은 해시태그(#태그) = 글 태그. 첫 번째 태그를 대표 키워드로 씀
    hist.tags[p.no] = [...new Set([...t.matchAll(/class="__se-hash-tag"[^>]*>\s*#([^<]+)</g)].map(m => m[1].trim()).filter(Boolean))].slice(0, 10);
    hist.tagAt[p.no] = TODAY; tagFetched++;
  } catch (e) { console.log('태그 실패', p.no); tagFail++; }
  await sleep(300);
}
console.log('태그 새로 확인', tagFetched);
if (tagFail && !tagFetched) WARN.push('글 태그를 가져오지 못했어요');

// 5) 키워드 정하기: 직접 지정 > 첫 번째 태그 > 자동 추정
const STOP = new Set(['추천', '후기', '솔직후기', '리뷰', '방문', '직접', '내돈내산', '정리', '소개', '방법', '먹어봤어요', '다녀왔어요', '추천해요', '알려드릴게요']);
const autoKw = p => p.place || p.title.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w && !STOP.has(w)).slice(0, 3).join(' ');
for (const p of targets) {
  let kw, src;
  if (hist.kwSrc[p.no] === 'manual' && hist.kw[p.no]) { kw = hist.kw[p.no]; src = 'manual'; }
  else if (hist.tags[p.no]?.length) { kw = hist.tags[p.no][0]; src = 'tag'; }
  else { kw = autoKw(p); src = 'auto'; }
  if (hist.kw[p.no] && hist.kw[p.no] !== kw) { delete hist.rh[p.no]; delete hist.ranks[p.no]; }
  hist.kw[p.no] = kw; hist.kwSrc[p.no] = src;
}

// 6) 검색 노출 순위 (하루 한 번 / 수동 실행 시 다시)
async function ranks(q) {
  const t = await get('https://search.naver.com/search.naver?ssc=tab.blog.all&sm=tab_jum&query=' + encodeURIComponent(q), 'text', { headers: { 'User-Agent': UA, 'Accept-Language': 'ko-KR,ko;q=0.9' } });
  return [...new Set([...t.matchAll(/https?:\/\/(?:m\.)?blog\.naver\.com\/([A-Za-z0-9_-]+)\/(\d{9,})/g)].map(m => m[1] + '/' + m[2]))];
}
const missing = targets.filter(p => hist.kw[p.no] && (!hist.ranks[p.no] || hist.ranks[p.no].at !== TODAY));
if (process.env.REFRESH_MODE !== 'quick' && (hist.rankedAt !== TODAY || process.env.FORCE_RANK === '1' || missing.length)) {
  const list = (hist.rankedAt !== TODAY || process.env.FORCE_RANK === '1') ? targets : missing;
  let ok = 0, fail = 0;
  for (const p of list) {
    const kw = hist.kw[p.no];
    if (!kw) continue;
    try {
      const a = await ranks(kw); await sleep(700);
      const b = await ranks(p.title); await sleep(700);
      if (!a.length && !b.length) { fail++; continue; }
      const me = B + '/' + p.no;
      const i1 = a.indexOf(me), io = a.findIndex(x => x.startsWith(B + '/') && x !== me), i2 = b.indexOf(me);
      const r = { kw, kwRank: i1 >= 0 ? i1 + 1 : null, titleRank: i2 >= 0 ? i2 + 1 : null, otherRank: io >= 0 ? io + 1 : null, at: TODAY };
      hist.ranks[p.no] = r;
      const rh = (hist.rh[p.no] ||= []);
      if (rh.length && rh.at(-1)[0] === TODAY) rh.pop();
      rh.push([TODAY, r.kwRank, r.titleRank]);
      if (rh.length > RH_KEEP) rh.splice(0, rh.length - RH_KEEP);
      ok++;
    } catch (e) { fail++; }
  }
  console.log(`순위 확인: ${list.length}개 중 성공 ${ok}, 실패 ${fail}`);
  if (list.length && fail > ok) WARN.push(`검색 순위 확인이 대부분 실패했어요 (${list.length}개 중 ${fail}개)`);
  else if (list.length >= 10 && ok && targets.every(p => !hist.ranks[p.no] || hist.ranks[p.no].at !== TODAY || (!hist.ranks[p.no].kwRank && !hist.ranks[p.no].titleRank))) WARN.push('검색 순위가 전부 30위 밖으로 나와요 (검색 결과 구조가 바뀌었을 수 있어요)');
  if (ok) {
    hist.rankedAt = TODAY;
    const rs = targets.map(p => hist.ranks[p.no]).filter(r => r && r.at === TODAY);
    hist.seoDaily[TODAY] = { n: rs.length, top10: rs.filter(r => r.kwRank && r.kwRank <= 10).length, top30: rs.filter(r => r.kwRank).length, title1: rs.filter(r => r.titleRank === 1).length };
  }
}

// 7) 데이터 묶기
const inWin = p => dDiff(TODAY, p.date) <= WINDOW;
const DATA = {
  checkedAt: TODAY, updatedAt: NOW, buildId: process.env.GITHUB_RUN_ID || null, rankedAt: hist.rankedAt || null,
  blog: { id: B, name: info.blogName, nick: info.nickName, subscribers: info.subscriberCount, totalVisitors: info.totalVisitorCount, profile: info.profileImagePath },
  visitors: Object.entries(hist.visitors).sort().map(([date, cnt]) => ({ date, cnt })),
  today, subsHist: hist.subs, seoDaily: hist.seoDaily, warnings: WARN,
  posts: posts.map(p => {
    const o = { no: p.no, title: p.title, date: p.date, h: p.h, cat: p.cat, s: p.s, c: p.c, thumb: p.thumb, url: p.url };
    if (hist.tags[p.no]?.length) o.tags = hist.tags[p.no].slice(0, 6);
    const r = hist.ranks[p.no];
    if (r && inWin(p)) Object.assign(o, { kw: r.kw, kwRank: r.kwRank, titleRank: r.titleRank, otherRank: r.otherRank, kwSrc: hist.kwSrc[p.no] || 'auto', rankAt: r.at, rh: (hist.rh[p.no] || []).slice(-30) });
    else if (inWin(p) && hist.kw[p.no]) Object.assign(o, { kw: hist.kw[p.no], kwSrc: hist.kwSrc[p.no] || 'auto', pending: true });
    return o;
  }),
};

// 8) 암호화해서 index.html 만들기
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
if (WARN.length) { await fs.writeFile('warn.txt', WARN.join('\n')); console.log('⚠ 경고:', WARN.join(' / ')); }
console.log(`완료: 글 ${posts.length}개, 방문자 기록 ${DATA.visitors.length}일, 오늘 ${today ? today.cnt : '-'}명, 구독자 ${info.subscriberCount}`);

