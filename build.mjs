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
for (const k of ['visitors', 'ranks', 'kw', 'kwSrc', 'subs', 'tags', 'tagAt', 'tagStatus', 'rh', 'seoDaily']) hist[k] ??= {};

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

// ---- 발행 시 등록한 첫 번째 해시태그만 키워드로 사용 ----
const KEYWORD_RULE = 'first-published-hashtag-v1';
function migrateKeywordHistory(history, date) {
  if (history.keywordRule === KEYWORD_RULE) return false;
  // 방문자·구독자 기록은 유지하고, 이전 수동/제목 추정 키워드와 순위만 초기화.
  for (const key of ['kw', 'kwSrc', 'ranks', 'rh', 'seoDaily', 'tags', 'tagAt', 'tagStatus']) history[key] = {};
  history.rankedAt = null;
  history.keywordRule = KEYWORD_RULE;
  history.keywordSince = date;
  return true;
}
function publishedTags(payload, logNo) {
  if (!Array.isArray(payload?.taglist)) throw new Error('등록 태그 응답 형식 오류');
  if (payload.taglist.length === 0) return []; // 공개 글에서 등록 태그가 없으면 빈 목록을 반환함
  const item = payload.taglist.find(row => String(row.logno) === String(logNo));
  if (!item || item.msg || typeof item.tagName !== 'string') throw new Error('글의 등록 태그를 확인하지 못했어요');
  // 이 API의 tagName은 UTF-8 URI 인코딩된 쉼표 구분 목록이며 발행 태그 순서를 유지함.
  const decoded = decodeURIComponent(item.tagName);
  return [...new Set(decoded.split(',').map(tag => tag.trim().replace(/^#+/, '')).filter(Boolean))];
}
function setFirstTagKeyword(history, post) {
  const keyword = history.tags[post.no]?.[0] || '';
  if (history.kw[post.no] !== keyword || history.kwSrc[post.no] !== 'tag') {
    delete history.ranks[post.no];
    delete history.rh[post.no];
  }
  if (keyword) { history.kw[post.no] = keyword; history.kwSrc[post.no] = 'tag'; }
  else { delete history.kw[post.no]; delete history.kwSrc[post.no]; }
}

const migratedKeywordRule = migrateKeywordHistory(hist, TODAY);
const targets = posts.filter(p => dDiff(TODAY, p.date) <= WINDOW);
let tagFetched = 0, tagFail = 0;
// 기존 글도 모두 새 등록 태그 소스로 확인. 이후에는 하루 캐시, 최근 3일 글은 매 실행 확인.
for (const p of posts) {
  const fresh = dDiff(TODAY, p.date) <= 3;
  if (!migratedKeywordRule && !fresh && hist.tagAt[p.no] === TODAY && Array.isArray(hist.tags[p.no])) continue;
  try {
    const payload = await get(`https://blog.naver.com/BlogTagListInfo.naver?blogId=${B}&logNoList=${p.no}&logType=mylog`);
    const tags = publishedTags(payload, p.no);
    hist.tags[p.no] = tags; hist.tagAt[p.no] = TODAY;
    hist.tagStatus[p.no] = tags.length ? 'ok' : 'none'; tagFetched++;
  } catch (e) {
    hist.tagStatus[p.no] = hist.tags[p.no]?.length ? 'stale' : 'failed';
    console.log('등록 태그 조회 실패', p.no, e.message); tagFail++;
  }
  await sleep(250);
}
console.log(`등록 태그 확인: 성공 ${tagFetched}, 실패 ${tagFail}`);
if ((migratedKeywordRule && tagFail) || (!tagFetched && tagFail)) throw new Error('등록 태그를 모두 확인하지 못해 이전 데이터를 보존하고 배포를 중단해요');
if (!posts.some(p => hist.tags[p.no]?.length)) throw new Error('모든 등록 태그가 비어 있어 수집 이상 여부를 확인하기 전까지 이전 데이터를 보존해요');
if (tagFail) WARN.push(`등록 태그 ${tagFail}개를 확인하지 못했어요. 검증된 저장 태그가 없는 글은 순위를 계산하지 않아요`);
for (const p of posts) if (hist.tagStatus[p.no] === 'ok' || hist.tagStatus[p.no] === 'none') setFirstTagKeyword(hist, p);

// 6) 검색 노출 순위 (하루 한 번 / 수동 실행 시 다시)
async function ranks(q) {
  const t = await get('https://search.naver.com/search.naver?ssc=tab.blog.all&sm=tab_jum&query=' + encodeURIComponent(q), 'text', { headers: { 'User-Agent': UA, 'Accept-Language': 'ko-KR,ko;q=0.9' } });
  return [...new Set([...t.matchAll(/https?:\/\/(?:m\.)?blog\.naver\.com\/([A-Za-z0-9_-]+)\/(\d{9,})/g)].map(m => m[1] + '/' + m[2]))];
}
const rankCandidates = targets.filter(p => hist.tagStatus[p.no] === 'ok' && hist.kw[p.no]);
const missing = rankCandidates.filter(p => hist.kw[p.no] && (!hist.ranks[p.no] || hist.ranks[p.no].at !== TODAY));
if (process.env.REFRESH_MODE !== 'quick' && (hist.rankedAt !== TODAY || process.env.FORCE_RANK === '1' || missing.length)) {
  const list = (hist.rankedAt !== TODAY || process.env.FORCE_RANK === '1') ? rankCandidates : missing;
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
  if (fail) WARN.push(`검색 순위 ${list.length}개 중 ${fail}개는 확인하지 못했어요. 해당 글은 확인 대기 또는 마지막 확인일 기준으로 표시해요`);
  else if (list.length >= 10 && ok && rankCandidates.every(p => !hist.ranks[p.no] || hist.ranks[p.no].at !== TODAY || (!hist.ranks[p.no].kwRank && !hist.ranks[p.no].titleRank))) WARN.push('검색 순위가 전부 30위 밖으로 나와요 (검색 결과 구조가 바뀌었을 수 있어요)');
  if (ok) {
    hist.rankedAt = TODAY;
    const rs = rankCandidates.map(p => hist.ranks[p.no]).filter(r => r && r.at === TODAY);
    hist.seoDaily[TODAY] = { n: rs.length, top10: rs.filter(r => r.kwRank && r.kwRank <= 10).length, top30: rs.filter(r => r.kwRank).length, title1: rs.filter(r => r.titleRank === 1).length };
  }
}

// 7) 데이터 묶기
const inWin = p => dDiff(TODAY, p.date) <= WINDOW;
const DATA = {
  keywordRule: hist.keywordRule, keywordSince: hist.keywordSince,
  checkedAt: TODAY, updatedAt: NOW, buildId: process.env.GITHUB_RUN_ID || null, rankedAt: hist.rankedAt || null,
  blog: { id: B, name: info.blogName, nick: info.nickName, subscribers: info.subscriberCount, totalVisitors: info.totalVisitorCount, profile: info.profileImagePath },
  visitors: Object.entries(hist.visitors).sort().map(([date, cnt]) => ({ date, cnt })),
  today, subsHist: hist.subs, seoDaily: hist.seoDaily, warnings: WARN,
  posts: posts.map(p => {
    const o = { no: p.no, title: p.title, date: p.date, h: p.h, cat: p.cat, s: p.s, c: p.c, thumb: p.thumb, url: p.url };
    if (hist.tags[p.no]?.length) o.tags = hist.tags[p.no].slice(0, 6);
    o.tagStatus = hist.tagStatus[p.no] || 'failed';
    const r = hist.ranks[p.no];
    if (hist.tagStatus[p.no] === 'ok' && r && r.kw === hist.tags[p.no]?.[0] && inWin(p)) Object.assign(o, { kw: r.kw, kwRank: r.kwRank, titleRank: r.titleRank, otherRank: r.otherRank, kwSrc: 'tag', rankAt: r.at, rh: (hist.rh[p.no] || []).slice(-30) });
    else if (inWin(p) && hist.tagStatus[p.no] === 'ok' && hist.kw[p.no]) Object.assign(o, { kw: hist.kw[p.no], kwSrc: 'tag', pending: true });
    else if (inWin(p)) Object.assign(o, { pending: true, noKeyword: true });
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

