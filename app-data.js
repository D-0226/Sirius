/* ---------------- Google Sheets (published CSV) live source ---------------- */
// 正式な試合データ参照元：全学年データ タブ（team,date,category,score,result）
const ALL_GRADES_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTEA-Qh6qyA6ODIbsqqYmWh7AfABhhpJbpXLi571XVoj86uHFJaWgDYt3vbVKOm9gO3Y9i5Vxjqesub/pub?gid=664383665&single=true&output=csv';

function parseCSV(text){
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for(let i=0;i<text.length;i++){
    const c = text[i];
    if(inQuotes){
      if(c === '"'){
        if(text[i+1] === '"'){ field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else {
      if(c === '"') inQuotes = true;
      else if(c === ','){ row.push(field); field = ''; }
      else if(c === '\n' || c === '\r'){
        if(c === '\r' && text[i+1] === '\n') i++;
        row.push(field); field = '';
        rows.push(row); row = [];
      } else field += c;
    }
  }
  if(field !== '' || row.length){ row.push(field); rows.push(row); }
  return rows.filter(r => !(r.length===1 && r[0]===''));
}

// 同じ初期化中に戦績取込と未登録会場走査が同じ公開CSVを使うため、取得・解析結果を共有する。
let publishedMatchRowsPromise = null;
function getPublishedMatchRows(){
  if(!publishedMatchRowsPromise){
    publishedMatchRowsPromise = (async()=>{
      const totalStarted = performance.now();
      const fetchStarted = performance.now();
      const res = await fetch(ALL_GRADES_CSV_URL, {cache:'default'});
      const fetchMs = performance.now() - fetchStarted;
      if(!res.ok) throw new Error('HTTP '+res.status);
      const textStarted = performance.now();
      const csvText = await res.text();
      const textMs = performance.now() - textStarted;
      const resource = performance.getEntriesByName(ALL_GRADES_CSV_URL).slice(-1)[0];
      const cacheDiagnostics = {
        transferSize:resource ? resource.transferSize : null,
        encodedBodySize:resource ? resource.encodedBodySize : null,
        decodedBodySize:resource ? resource.decodedBodySize : null,
        cacheControl:res.headers.get('cache-control'),
        etag:res.headers.get('etag'),
        lastModified:res.headers.get('last-modified'),
        responseType:res.type
      };
      const parseStarted = performance.now();
      const rows = parseCSV(csvText);
      const parseMs = performance.now() - parseStarted;
      console.info('[SIRIUS DATA PERF]', {
        処理:'試合CSV',
        fetchMs:Math.round(fetchMs*10)/10,
        textMs:Math.round(textMs*10)/10,
        parseMs:Math.round(parseMs*10)/10,
        totalMs:Math.round((performance.now()-totalStarted)*10)/10,
        bytes:new Blob([csvText]).size,
        rows:rows.length,
        cache:cacheDiagnostics
      });
      return rows;
    })().catch(error=>{
      publishedMatchRowsPromise = null;
      console.error('[SIRIUS DATA PERF] 試合CSV取得失敗',error);
      throw error;
    });
  }
  return publishedMatchRowsPromise;
}

async function fetchAndImportCsv(url){
  const rows = url === ALL_GRADES_CSV_URL
    ? await getPublishedMatchRows()
    : await (async()=>{
        const res = await fetch(url, {cache:'no-store'});
        if(!res.ok) throw new Error('HTTP '+res.status);
        return parseCSV(await res.text());
      })();
  importRows(rows);
}

async function loadMatchesFromSheet({silent=false, rows=null} = {}){
  let ok = true;
  try{
    if(Array.isArray(rows)) importRows(rows);
    else await fetchAndImportCsv(ALL_GRADES_CSV_URL);
  }catch(err){
    console.error('全学年データ タブの取得に失敗', err);
    ok = false;
  }
  if(!ok && !silent) toast('Google Sheetsからの読み込みに失敗しました');
  return ok;
}



/* ---------------- FC SIRIUS upcoming fixtures (Google Apps Script JSONP) ---------------- */
// Code.gsをウェブアプリとしてデプロイし、ここに /exec URLを設定してください。
const SIRIUS_UPCOMING_API_URL = 'https://script.google.com/macros/s/AKfycbwo1C-XsWwk8l1JRMe0yyWR9jQzVyCoURTiEjzKKCuLM9O775H9vWouCRKoZQNINnfWhA/exec';
const SIRIUS_GROUND_CATALOG_API_URL = SIRIUS_UPCOMING_API_URL;
let siriusGroundCatalog = [];
let siriusGroundCatalogLoaded = false;
let siriusGroundCatalogLoadPromise = null;

// 会場カタログはGASのJSONP APIから取得。取得失敗時も既存の会場マスタ表示は継続する。
function loadSiriusGroundCatalog({force=false} = {}){
  if(siriusGroundCatalogLoaded && !force) return Promise.resolve(true);
  if(siriusGroundCatalogLoadPromise && !force) return siriusGroundCatalogLoadPromise;
  if(!SIRIUS_GROUND_CATALOG_API_URL || SIRIUS_GROUND_CATALOG_API_URL.indexOf('/exec') < 0){
    console.warn('会場カタログAPI URLが未設定です');
    return Promise.resolve(false);
  }
  siriusGroundCatalogLoadPromise = new Promise(resolve=>{
    const requestStarted = performance.now();
    const callbackName = '__siriusGroundCatalogCallback_' + Date.now() + '_' + Math.floor(Math.random()*100000);
    const script = document.createElement('script');
    let finished = false;
    const cleanup = ()=>{
      if(script.parentNode) script.parentNode.removeChild(script);
      try{ delete window[callbackName]; }catch(_){ window[callbackName] = undefined; }
    };
    const finish = ok=>{
      if(finished) return;
      finished = true;
      clearTimeout(timer);
      cleanup();
      siriusGroundCatalogLoadPromise = null;
      resolve(ok);
    };
    const timer = setTimeout(()=>{
      console.warn('会場カタログAPIがタイムアウトしました');
      finish(false);
    },20000);
    window[callbackName] = payload=>{
      if(payload && payload.ok && Array.isArray(payload.grounds)){
        siriusGroundCatalog = payload.grounds;
        siriusGroundCatalogLoaded = true;
        const resource = performance.getEntriesByName(script.src).slice(-1)[0];
        console.info('[SIRIUS DATA PERF]', {
          処理:'会場カタログAPI',
          totalMs:Math.round((performance.now()-requestStarted)*10)/10,
          rows:payload.grounds.length,
          coordinateRows:payload.grounds.filter(g=>g.lat!==null && g.lat!=='' && g.lng!==null && g.lng!=='' && Number.isFinite(Number(g.lat)) && Number.isFinite(Number(g.lng))).length,
          transferSize:resource ? resource.transferSize : null,
          encodedBodySize:resource ? resource.encodedBodySize : null
        });
        finish(true);
      }else{
        console.warn('会場カタログAPI応答が不正です', payload && payload.error);
        finish(false);
      }
    };
    script.onerror = ()=>{
      console.warn('会場カタログAPIに接続できませんでした');
      finish(false);
    };
    script.src = SIRIUS_GROUND_CATALOG_API_URL + (SIRIUS_GROUND_CATALOG_API_URL.includes('?')?'&':'?') +
      'type=grounds&callback=' + encodeURIComponent(callbackName) + '&_=' + Date.now();
    document.head.appendChild(script);
  });
  return siriusGroundCatalogLoadPromise;
}

let siriusUpcomingMatches = [];
const SIRIUS_UPCOMING_CACHE_KEY = 'fcsirius_upcoming_matches_v1';
let siriusUpcomingCacheAvailable = false;

// 前回の正常取得結果を同期的に復元。ネットワーク応答を待たず予定を表示する。
function loadCachedSiriusUpcomingMatches(){
  try{
    const raw = localStorage.getItem(SIRIUS_UPCOMING_CACHE_KEY);
    if(!raw) return false;
    const cached = JSON.parse(raw);
    if(!cached || !Array.isArray(cached.matches)) return false;
    siriusUpcomingMatches = cached.matches;
    siriusUpcomingCacheAvailable = true;
    renderSiriusUpcomingPanel({
      ok:true,
      matches:cached.matches,
      fetchedAt:cached.fetchedAt || '',
      cached:true
    });
    console.info('[SIRIUS UPCOMING CACHE]', {
      status:'hit',
      rows:cached.matches.length,
      cachedAt:cached.cachedAt || ''
    });
    return true;
  }catch(error){
    console.warn('[SIRIUS UPCOMING CACHE] 読込失敗',error);
    return false;
  }
}

function saveSiriusUpcomingMatches(payload){
  try{
    if(!payload || !Array.isArray(payload.matches)) return;
    localStorage.setItem(SIRIUS_UPCOMING_CACHE_KEY,JSON.stringify({
      matches:payload.matches,
      fetchedAt:payload.fetchedAt || '',
      cachedAt:new Date().toISOString()
    }));
    siriusUpcomingCacheAvailable = true;
  }catch(error){
    console.warn('[SIRIUS UPCOMING CACHE] 保存失敗',error);
  }
}

function loadSiriusUpcomingMatches(){
  // 予定パネルを先に表示し、同時に最新データを取得する。
  if(!siriusUpcomingCacheAvailable) loadCachedSiriusUpcomingMatches();
  if(!SIRIUS_UPCOMING_API_URL || SIRIUS_UPCOMING_API_URL.indexOf('/exec') < 0 || SIRIUS_UPCOMING_API_URL.startsWith('PASTE_')){
    console.warn('SIRIUS予定取得: SIRIUS_UPCOMING_API_URL が未設定です');
    if(!siriusUpcomingCacheAvailable) renderSiriusUpcomingPanel({ok:false,error:'予定取得APIが未設定です'});
    return Promise.resolve(false);
  }
  const requestStarted = performance.now();
  return new Promise(resolve=>{
    const callbackName = '__siriusUpcomingCallback_' + Date.now() + '_' + Math.floor(Math.random()*100000);
    const script = document.createElement('script');
    let finished = false;
    const finish = ok=>{
      if(finished) return;
      finished = true;
      clearTimeout(timer);
      cleanup();
      console.info('[SIRIUS UPCOMING PERF]',{
        処理:'試合予定API',
        totalMs:Math.round((performance.now()-requestStarted)*10)/10,
        result:ok?'success':'failure',
        cacheUsed:siriusUpcomingCacheAvailable
      });
      resolve(ok);
    };
    const cleanup = ()=>{
      if(script.parentNode) script.parentNode.removeChild(script);
      try{ delete window[callbackName]; }catch(_){ window[callbackName] = undefined; }
    };
    const timer = setTimeout(()=>{
      if(siriusUpcomingCacheAvailable){
        console.warn('試合予定APIがタイムアウトしました。前回取得データを表示しています。');
      }else{
        renderSiriusUpcomingPanel({ok:false,error:'公式サイトの予定取得がタイムアウトしました'});
      }
      finish(false);
    },15000);
    window[callbackName] = payload=>{
      if(finished) return;
      if(payload && payload.ok && Array.isArray(payload.matches)){
        siriusUpcomingMatches = payload.matches;
        siriusUpcomingCacheAvailable = true;
        saveSiriusUpcomingMatches(payload);
        renderSiriusUpcomingPanel(payload);
        if(typeof addUpcomingGroundCandidates==='function' && typeof grounds!=='undefined' && Object.keys(grounds).length){
          addUpcomingGroundCandidates(siriusUpcomingMatches);
          void plotUnregisteredGroundCandidates(15);
        }
        finish(true);
      }else{
        if(!siriusUpcomingCacheAvailable){
          renderSiriusUpcomingPanel({ok:false,error:(payload&&payload.error)||'予定を取得できませんでした'});
        }else{
          console.warn('予定APIの応答が不正です。前回取得データを維持します。',payload && payload.error);
        }
        finish(false);
      }
    };
    script.onerror = ()=>{
      if(finished) return;
      if(siriusUpcomingCacheAvailable){
        console.warn('予定取得APIに接続できませんでした。前回取得データを表示しています。');
      }else{
        renderSiriusUpcomingPanel({ok:false,error:'予定取得APIに接続できませんでした'});
      }
      finish(false);
    };
    script.src = SIRIUS_UPCOMING_API_URL + (SIRIUS_UPCOMING_API_URL.includes('?')?'&':'?') +
      'callback=' + encodeURIComponent(callbackName) + '&_=' + Date.now();
    document.head.appendChild(script);
  });
}

let siriusUpcomingPayload = null;

function normalizeUpcomingGrade(value){
  const text = String(value || '').toUpperCase()
    .replace(/[Ｕｕ]/g,'U')
    .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/[\s\u3000]/g,'')
    .replace(/[‐‑‒–—―−﹣－]/g,'-')
    .replace(/／/g,'/')
    .replace(/．/g,'.');
  const match = text.match(/U-?(\d{1,2})/);
  if(match) return 'U-' + Number(match[1]);

  // 日本語の学年表記もU学年へ統一（1年生＝U-7、6年生＝U-12）。
  const yearMatch = text.match(/([1-6一二三四五六])年生?/);
  if(yearMatch){
    const yearMap = {'1':7,'2':8,'3':9,'4':10,'5':11,'6':12,'一':7,'二':8,'三':9,'四':10,'五':11,'六':12};
    return 'U-' + yearMap[yearMatch[1]];
  }
  if(/園児|年少|年中|年長|幼児/.test(text)) return 'U-6';
  return text;
}

// 複数学年表記・全角数字・日本語学年表記をまとめて抽出する。
function normalizeUpcomingGrades(value){
  const text = String(value || '').toUpperCase()
    .replace(/[Ｕｕ]/g,'U')
    .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/[\s\u3000]/g,'')
    .replace(/[‐‑‒–—―−﹣－]/g,'-')
    .replace(/／/g,'/')
    .replace(/．/g,'.');
  const grades = (text.match(/U-?\d{1,2}/g) || []).map(match => normalizeUpcomingGrade(match));

  // U-6.7 / U6・7 / U-6/U-7 などの複数学年表記を吸収する。
  const shorthandPattern = /U-?(\d{1,2})[.・\/、,＋+&](\d{1,2})(?!\d)/g;
  let shorthand;
  while((shorthand = shorthandPattern.exec(text)) !== null){
    grades.push('U-' + Number(shorthand[1]), 'U-' + Number(shorthand[2]));
  }

  // 1年生、１年生、一年生などの表記をU学年へ変換する。
  const yearPattern = /([1-6一二三四五六])年生?/g;
  let year;
  const yearMap = {'1':7,'2':8,'3':9,'4':10,'5':11,'6':12,'一':7,'二':8,'三':9,'四':10,'五':11,'六':12};
  while((year = yearPattern.exec(text)) !== null){
    grades.push('U-' + yearMap[year[1]]);
  }
  if(/園児|年少|年中|年長|幼児/.test(text)) grades.push('U-6');

  return grades.length ? [...new Set(grades)] : [normalizeUpcomingGrade(value)];
}
function parseUpcomingDate(value){
  const text = String(value || '').trim();
  let match = text.match(/(\d{4})[\/年.-]\s*(\d{1,2})[\/月.-]\s*(\d{1,2})/);
  if(!match) return null;
  const date = new Date(Number(match[1]), Number(match[2])-1, Number(match[3]));
  if(date.getFullYear() !== Number(match[1]) || date.getMonth() !== Number(match[2])-1 || date.getDate() !== Number(match[3])) return null;
  date.setHours(0,0,0,0);
  return date;
}

function upcomingDateLabel(value){
  const date = parseUpcomingDate(value);
  if(!date) return {key:'unknown',main:value || '日付未定',sub:''};
  const now = new Date();
  now.setHours(0,0,0,0);
  const days = Math.round((date.getTime()-now.getTime())/86400000);
  const weekday = ['日','月','火','水','木','金','土'][date.getDay()];
  let relative = '';
  if(days === 0) relative = '今日';
  else if(days === 1) relative = '明日';
  else if(days > 1) relative = 'あと' + days + '日';
  else relative = Math.abs(days) + '日前';
  return {
    key: date.getFullYear() + '-' + String(date.getMonth()+1).padStart(2,'0') + '-' + String(date.getDate()).padStart(2,'0'),
    main: (date.getMonth()+1) + '/' + date.getDate() + '（' + weekday + '）',
    sub: relative,
    days: days
  };
}

function focusUpcomingVenue(venue){
  const normalize = value => String(value || '').normalize('NFKC').replace(/[\\s\\u3000]/g,'').toLowerCase();
  const target = normalize(venue);
  const ground = typeof grounds !== 'undefined' ? Object.values(grounds).find(g => {
    const name = normalize(g.name);
    return name && (name === target || name.includes(target) || target.includes(name));
  }) : null;
  const marker = ground && typeof groundMarkers !== 'undefined' ? groundMarkers[ground.name] : null;
  if(ground && marker && typeof map !== 'undefined'){
    map.flyTo([ground.lat,ground.lng],Math.max(map.getZoom(),15));
    marker.openPopup();
    return;
  }
  const catalogMatch = Array.isArray(siriusGroundCatalog) ? siriusGroundCatalog.find(g=>{
    const name=normalize(g.ground);
    return name && (name===target || name.includes(target) || target.includes(name)) &&
      g.lat!==null && g.lat!=='' && g.lng!==null && g.lng!=='' && Number.isFinite(Number(g.lat)) && Number.isFinite(Number(g.lng));
  }) : null;
  const provisionalName = catalogMatch && Object.keys(provisionalGroundMarkers || {}).find(name=>normalize(name)===normalize(catalogMatch.ground));
  const provisionalMarker = provisionalName && provisionalGroundMarkers[provisionalName];
  if(provisionalMarker && typeof map !== 'undefined'){
    map.flyTo(provisionalMarker.getLatLng(),Math.max(map.getZoom(),15));
    provisionalMarker.openPopup();
    return;
  }
  window.open('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(venue),'_blank','noopener');
}

function extractUpcomingOpponent(match){
  if(!match || typeof match !== 'object') return '';
  const direct = [match.opponent, match.opponentName, match.opponentTeam, match.opponentTeams, match.vs, match.versus]
    .find(value => typeof value === 'string' && value.trim());
  if(direct) return String(direct).trim().replace(/^VS[：:\s　]*/i, '').trim();

  // 公式予定では対戦相手が「VS ...」行として掲載されることがある。
  const sources = [match.title, match.name, match.description, match.team, match.event].filter(value => typeof value === 'string');
  for(const source of sources){
    const text = source.trim();
    const vsMatch = text.match(/(?:^|[\s　・｜|])VS[：:\s　]+(.+)$/i);
    if(vsMatch && vsMatch[1].trim()) return vsMatch[1].trim();
  }
  return '';
}

function renderSiriusUpcomingPanel(payload){
  siriusUpcomingPayload = payload || null;
  let panel = document.getElementById('siriusUpcomingPanel');
  if(!panel){
    panel = document.createElement('section');
    panel.id = 'siriusUpcomingPanel';
    panel.setAttribute('aria-label','FC SIRIUS今後の試合予定');
    panel.style.cssText = 'position:fixed;z-index:1200;right:10px;bottom:10px;width:min(420px,calc(100vw - 20px));max-height:min(68vh,600px);overflow:hidden;background:#fff;color:#1f2937;border:1px solid #cbd5e1;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.22);font:14px/1.45 system-ui,-apple-system,sans-serif;';
    document.body.appendChild(panel);
  }
  // 対戦情報が展開されている間は予定パネルを一時的に隠し、スマホ縦横での重なりを防ぐ。
  const syncUpcomingPanelVisibility = () => {
    const toggle = document.getElementById('matchInfoToggle');
    const matchInfoExpanded = !!toggle && toggle.getAttribute('aria-expanded') === 'true';
    const isMobileLayout = window.matchMedia('(max-width: 600px), (orientation: landscape) and (max-height: 600px)').matches;
    panel.style.display = isMobileLayout && matchInfoExpanded ? 'none' : '';
  };
  if(!panel.dataset.layoutSyncBound){
    panel.dataset.layoutSyncBound = '1';
    const bindMatchToggle = () => {
      const toggle = document.getElementById('matchInfoToggle');
      if(toggle && !toggle.dataset.upcomingSyncBound){
        toggle.dataset.upcomingSyncBound = '1';
        toggle.addEventListener('click', () => requestAnimationFrame(syncUpcomingPanelVisibility));
      }
    };
    bindMatchToggle();
    window.addEventListener('resize', syncUpcomingPanelVisibility);
    window.addEventListener('orientationchange', syncUpcomingPanelVisibility);
    // match-info-toggle は遅れて生成される場合があるため、DOM変化にも追従する。
    const observer = new MutationObserver(() => {
      bindMatchToggle();
      syncUpcomingPanelVisibility();
    });
    observer.observe(document.body, {childList:true,subtree:true});
  }
  syncUpcomingPanelVisibility();

  const allMatches = payload && payload.ok && Array.isArray(payload.matches) ? payload.matches : [];
  const selectedGrade = typeof currentGrade !== 'undefined' ? currentGrade : '';
  const gradeMatches = allMatches.filter(m => normalizeUpcomingGrades([m.category,m.title,m.team,m.name,m.description].filter(Boolean).join(' ')).includes(normalizeUpcomingGrade(selectedGrade)));
  const sortedMatches = gradeMatches.slice().sort((a,b) => {
    const da = parseUpcomingDate(a.date), db = parseUpcomingDate(b.date);
    if(da && db) return da - db || String(a.time||'').localeCompare(String(b.time||''));
    if(da) return -1;
    if(db) return 1;
    return String(a.date||'').localeCompare(String(b.date||''));
  });
  const visibleMatches = sortedMatches.slice(0,30);
  const header = '<button type="button" id="siriusUpcomingToggle" aria-expanded="true" style="display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;border:0;background:#123b65;color:white;padding:11px 13px;font-weight:700;text-align:left;cursor:pointer"><span style="min-width:0">⚽ 直近の試合予定 <span style="font-size:12px;font-weight:500;opacity:.9">' + escapeHtml(selectedGrade ? (GRADE_LABELS[selectedGrade] || selectedGrade) : '') + '</span><span style="display:block;font-size:11px;font-weight:500;opacity:.85;margin-top:2px">' + visibleMatches.length + '件表示' + (gradeMatches.length > visibleMatches.length ? '（全' + gradeMatches.length + '件）' : '') + '</span></span><span id="siriusUpcomingArrow" aria-hidden="true">▾</span></button>';

  let body = '';
  if(!payload || !payload.ok){
    body = '<div style="padding:14px;color:#9a3412">' + escapeHtml(payload && payload.error ? payload.error : '予定を取得できませんでした') + '<div style="font-size:12px;margin-top:6px">設定と公式サイトの公開状態を確認してください。</div></div>';
  }else if(allMatches.length === 0){
    body = '<div style="padding:14px;color:#64748b">現在、取得できる今後の試合予定はありません。</div>';
  }else if(gradeMatches.length === 0){
    body = '<div style="padding:14px;color:#64748b"><strong>' + escapeHtml(GRADE_LABELS[selectedGrade] || selectedGrade) + 'の予定は見つかりませんでした。</strong><div style="margin-top:5px;font-size:12px">上部の学年フィルタを切り替えると、予定も連動して切り替わります。</div></div>';
  }else{
    const groups = [];
    const groupMap = {};
    visibleMatches.forEach(m => {
      const info = upcomingDateLabel(m.date);
      const key = info.key;
      if(!groupMap[key]){
        groupMap[key] = {info:info,matches:[]};
        groups.push(groupMap[key]);
      }
      groupMap[key].matches.push(m);
    });
    body = '<div id="siriusUpcomingBody" style="overflow:auto;max-height:min(58vh,520px);padding:8px 10px 10px;-webkit-overflow-scrolling:touch">';
    body += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:0 2px 7px;color:#64748b;font-size:11px"><span>日付ごとに表示・学年フィルタ連動</span><span>' + gradeMatches.length + '試合</span></div>';
    groups.forEach(group => {
      body += '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:9px 1px 4px;padding:0 2px"><strong style="font-size:13px;color:#334155">' + escapeHtml(group.info.main) + '</strong><span style="font-size:10px;color:' + (group.info.days >= 0 && group.info.days <= 2 ? '#b45309' : '#64748b') + ';font-weight:700">' + escapeHtml(group.info.sub || '') + ' · ' + group.matches.length + '試合</span></div>';
      group.matches.forEach(m => {
        const category = normalizeUpcomingGrades([m.category,m.title,m.team,m.name,m.description].filter(Boolean).join(' ')).includes(normalizeUpcomingGrade(selectedGrade)) ? selectedGrade : (m.category || selectedGrade);
        body += '<article style="padding:9px 10px;margin-bottom:6px;border:1px solid #e2e8f0;border-radius:10px;background:' + (group.info.days >= 0 && group.info.days <= 2 ? '#fffaf0' : '#fff') + ';border-left:3px solid ' + (group.info.days === 0 ? '#dc2626' : (group.info.days >= 0 && group.info.days <= 2 ? '#d97706' : '#cbd5e1')) + '">';
        body += '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">';
        if(m.time) body += '<strong style="font-size:12px;color:#334155">集合 ' + escapeHtml(m.time) + '</strong>';
        if(m.endTime) body += '<strong style="font-size:12px;color:#0f766e">終了予定 ' + escapeHtml(m.endTime) + '</strong>';
        body += '<span style="font-size:10px;background:#e0f2fe;color:#075985;padding:2px 7px;border-radius:99px">' + escapeHtml(category) + '</span>';
        if(group.info.days === 0) body += '<span style="font-size:10px;background:#fee2e2;color:#991b1b;padding:2px 7px;border-radius:99px">今日</span>';
        else if(group.info.days === 1) body += '<span style="font-size:10px;background:#ffedd5;color:#9a3412;padding:2px 7px;border-radius:99px">明日</span>';
        body += '</div>';
        body += '<div style="font-size:13px;font-weight:700;margin-top:5px;line-height:1.4;overflow-wrap:anywhere">' + escapeHtml(m.title || '試合予定') + '</div>';
        const opponentText = extractUpcomingOpponent(m);
        if(opponentText){
          body += '<div style="display:flex;align-items:flex-start;gap:6px;margin-top:5px;font-size:12px;line-height:1.4;overflow-wrap:anywhere;color:#334155"><strong style="flex-shrink:0;color:#0f766e">対戦相手</strong><span>' + escapeHtml(opponentText) + '</span></div>';
        }
        const venueValue = [m.venue, m.groundName, m.ground, m.location, m.place, m.field, m.stadium, m.会場, m.グラウンド]
          .find(value => typeof value === 'string' && value.trim()) || '';
        const venueText = String(venueValue).trim();
        if(venueText){
          const normalizeVenue = value => String(value || '').replace(/[\\s\\u3000]/g,'').replace(/[（]/g,'(').replace(/[）]/g,')').toLowerCase();
          const venueKey = normalizeVenue(venueText);
          const knownGround = typeof grounds !== 'undefined' ? Object.values(grounds).find(g => {
            const groundName = normalizeVenue(g.name);
            return groundName && (groundName === venueKey || groundName.includes(venueKey) || venueKey.includes(groundName));
          }) : null;
          const displayGroundName = knownGround ? knownGround.name : venueText;
          body += '<button type="button" data-upcoming-venue="' + escapeHtml(venueText) + '" style="display:flex;align-items:flex-start;gap:7px;width:100%;text-align:left;margin-top:7px;padding:7px 8px;border:1px solid #dbeafe;border-radius:8px;background:#eff6ff;color:#1d4ed8;font-size:12px;cursor:pointer;overflow-wrap:anywhere"><span aria-hidden="true" style="font-size:16px;line-height:1.2">🏟️</span><span style="min-width:0"><strong style="display:block">' + escapeHtml(displayGroundName) + '</strong>' + (knownGround && knownGround.address ? '<span style="display:block;color:#64748b;font-size:11px;margin-top:2px">📍 ' + escapeHtml(knownGround.address) + '</span>' : '') + '<span style="display:block;font-size:10px;margin-top:2px">🗺️ 地図で確認 ›</span></span></button>';
        }else{
          body += '<div style="display:flex;align-items:flex-start;gap:7px;margin-top:7px;padding:7px 8px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;color:#64748b;font-size:12px"><span aria-hidden="true" style="font-size:16px">🏟️</span><span>グラウンド情報は公式予定に記載されていません</span></div>';
        }
        if(m.sourceUrl) body += '<div style="margin-top:5px;font-size:11px"><a href="' + escapeHtml(m.sourceUrl) + '" target="_blank" rel="noopener noreferrer" style="color:#2563eb;text-decoration:none">公式ページを見る ↗</a></div>';
        body += '</article>';
      });
    });
    if(gradeMatches.length > visibleMatches.length) body += '<div style="padding:8px;text-align:center;color:#64748b;font-size:11px">表示は直近30件までです。</div>';
    body += '</div>';
  }

  panel.innerHTML = header + '<div id="siriusUpcomingContent">' + body + '</div>';
  const toggle = panel.querySelector('#siriusUpcomingToggle');
  toggle.addEventListener('click',()=>{
    const content = panel.querySelector('#siriusUpcomingContent');
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded',String(!isOpen));
    content.style.display = isOpen ? 'none' : 'block';
    const arrow = panel.querySelector('#siriusUpcomingArrow');
    if(arrow) arrow.textContent = isOpen ? '▸' : '▾';
  });
  panel.querySelectorAll('[data-upcoming-venue]').forEach(button=>{
    button.addEventListener('click',()=>focusUpcomingVenue(button.getAttribute('data-upcoming-venue') || ''));
  });
}
/* ---------------- smart file import (Excel/CSV, points or matches) ---------------- */
const RESULT_MAP = { Win:'勝', Lose:'敗', Draw:'分', 勝:'勝', 敗:'敗', 分:'分' };

function normalizeDateStr(s){
  s = (s||'').trim();
  let m = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if(m) return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  return s;
}

function normalizeForMatch(s){
  return (s||'').replace(/\s+/g,'').toLowerCase();
}

// シート側の入力ゆれ・誤字を、地図側の正式名称に読み替えるための対応表
const TEAM_NAME_ALIASES = {
  'FC golazo goi一宮': 'FC golazo gol一宮',
  'RED BAZZ': 'RED BUZZ',
  'FC Toyotake': 'FC Toyoake',
  // 学年・A/B表記付きの対戦相手は、地図上のチーム代表地点に紐づける
  '弥富JSS U-7A': '弥富JSS',
  '弥富JSS U-7B': '弥富JSS',
};

function createTeamPointLookup(){
  const exact = new Map(), normalized = new Map();
  (Array.isArray(points)?points:[]).forEach(point=>{
    const name=String(point.name||'').trim();
    if(!exact.has(name)) exact.set(name,point);
    const norm=normalizeForMatch(name);
    if(norm&&!normalized.has(norm)) normalized.set(norm,point);
  });
  return name=>{
    const clean=String(name||'').trim();
    let point=exact.get(clean);
    if(!point && TEAM_NAME_ALIASES[clean]) point=exact.get(TEAM_NAME_ALIASES[clean]);
    if(!point) point=normalized.get(normalizeForMatch(clean));
    if(!point){
      const base=clean.replace(/[\\s\\u3000]+[AB]$/i,'').trim();
      if(base && base!==clean) point=exact.get(base)||normalized.get(normalizeForMatch(base));
    }
    return point||null;
  };
}

function findTeamPoint(name){
  const clean = String(name||'').trim();
  let p = points.find(pp=>String(pp.name||'').trim()===clean);
  if(!p && TEAM_NAME_ALIASES[clean]){
    const aliasTarget = TEAM_NAME_ALIASES[clean];
    p = points.find(pp=>String(pp.name||'').trim()===aliasTarget);
  }
  if(!p){
    const norm = normalizeForMatch(clean);
    p = points.find(pp=>normalizeForMatch(pp.name)===norm);
  }
  // 地図上の地点は統合するが、戦績レコードには元のA/B等のチーム名を保持する。
  // A/Bだけを末尾表記として除去し、除去後の名前が実在する地図マスターにある場合に限り統合。
  // 例:「八事FC A」→「八事FC」。A/B地点自体がマスターにある場合は完全一致を優先する。
  if(!p){
    const base = clean.replace(/[\\s\\u3000]+[AB]$/i,'').trim();
    if(base && base!==clean){
      p = points.find(pp=>String(pp.name||'').trim()===base);
      if(!p){
        const baseNorm=normalizeForMatch(base);
        p = points.find(pp=>normalizeForMatch(pp.name)===baseNorm);
      }
    }
  }
  return p;
}

function matchKey(teamId, m, includeOpponentName=true){
  const parts=[teamId, m.date||'', m.category||'', m.score||'', m.result||'', m.siriusTeam||'', m.pkScore||''];
  if(includeOpponentName) parts.push(m.opponentTeamName||'');
  return parts.join('|');
}
// 元チーム名を持たない既存レコードとの重複も確認する。
// ただし、新たに登録したA/Bレコード同士は元チーム名付きキーで区別する。
function hasMatchKey(existingKeys, teamId, match){
  return existingKeys.has(matchKey(teamId, match, true)) ||
    existingKeys.has(matchKey(teamId, match, false));
}

function isSiriusTeamName(name){
  const n=String(name||'').replace(/[\s\u3000]+/g,'').toUpperCase();
  return n.indexOf('FCSIRIUS')===0 || n.indexOf('FCシリウス')===0;
}
function normalizeInternalTeamName(name){
  return String(name||'').replace(/[\s\u3000]+/g,'').toUpperCase();
}
function flipResult(result){
  return result==='勝'?'敗':result==='敗'?'勝':result;
}
function invertScore(score){
  const m=String(score||'').match(/^(\d+)\s*[-－―−:]\s*(\d+)$/);
  return m ? m[2]+'-'+m[1] : String(score||'');
}
function upsertInternalMatch(row){
  const side=String(row.siriusTeam||'').trim(), opponent=String(row.team||'').trim();
  if(!side || !opponent || !isSiriusTeamName(side) || !isSiriusTeamName(opponent)) return false;
  const sideFirst=normalizeInternalTeamName(side).localeCompare(normalizeInternalTeamName(opponent),'en')<=0;
  const teamA=sideFirst?side:opponent, teamB=sideFirst?opponent:side;
  const score=sideFirst?row.score:invertScore(row.score);
  const pkScore=sideFirst?row.pkScore:invertScore(row.pkScore);
  let result=sideFirst?row.result:flipResult(row.result);
  const scoreParts=String(score||'').match(/^(\d+)-(\d+)$/);
  const pkParts=String(pkScore||'').match(/^(\d+)-(\d+)$/);
  if(scoreParts && Number(scoreParts[1])!==Number(scoreParts[2])) result=Number(scoreParts[1])>Number(scoreParts[2])?'勝':'敗';
  else if(pkParts && Number(pkParts[1])!==Number(pkParts[2])) result=Number(pkParts[1])>Number(pkParts[2])?'勝':'敗';
  const item={date:row.date||'',category:row.category||'',teamA,teamB,score,pkScore,result,matchType:'internal',source:'official'};
  const key=[item.date,item.category,normalizeInternalTeamName(teamA),normalizeInternalTeamName(teamB),item.score,item.pkScore].join('|');
  if(internalMatches.some(m=>[m.date,m.category,normalizeInternalTeamName(m.teamA),normalizeInternalTeamName(m.teamB),m.score||'',m.pkScore||''].join('|')===key)) return false;
  internalMatches.push(item);
  return true;
}

function refreshMarkerVisual(p){
  const marker = markers[p.id];
  if(!marker) return;
  marker.setPopupContent(popupHtml(p));
  const v = teamVisual(p.matches);
  marker.setIcon(makeIcon(p.id===selectedId, v.color, v.skull));
}


/* ---------------- 未登録対戦相手の検出・保留 ---------------- */
const UNMATCHED_OPPONENTS_STORAGE_KEY = 'gsi_unmatched_opponents';
let unmatchedOpponents = [];
async function loadUnmatchedOpponents(){
  try{
    const raw = window.localStorage.getItem(UNMATCHED_OPPONENTS_STORAGE_KEY);
    const value = raw ? JSON.parse(raw) : [];
    unmatchedOpponents = Array.isArray(value) ? value : [];
  }catch(e){
    unmatchedOpponents = [];
    console.warn('未登録対戦相手の読み込みに失敗', e);
  }
}
async function saveUnmatchedOpponents(){
  try{
    window.localStorage.setItem(UNMATCHED_OPPONENTS_STORAGE_KEY, JSON.stringify(unmatchedOpponents));
  }catch(e){
    console.error('未登録対戦相手の保存に失敗', e);
  }
}
function queueUnmatchedOpponent(name,match,index=null){
  const clean=String(name||'').trim(); if(!clean)return;
  let item=index ? index.get(clean) : unmatchedOpponents.find(x=>String(x.name||'').trim()===clean);
  if(!item){
    item={name:clean,matches:[],firstSeenAt:new Date().toISOString()};
    unmatchedOpponents.push(item);
    if(index) index.set(clean,item);
  }
  const m={...match}; const key=[m.date||'',m.category||'',m.score||'',m.result||'',m.siriusTeam||''].join('|');
  if(!item.matches.some(x=>[x.date||'',x.category||'',x.score||'',x.result||'',x.siriusTeam||''].join('|')===key))item.matches.push(m);
}
/* Batch location initialization: register only search results whose display name explicitly contains the team name.
   Unconfirmed locations are held instead of pinning a guessed location. */
async function autoRegisterUnmatchedOpponentsBatch(maxItems=5){
  // Nominatimの大量連続検索を避ける。明示的に呼び出した場合も1回最大5件に制限する。
  const pending=unmatchedOpponents.slice(0,Math.max(0,Math.min(5,Number(maxItems)||0))); let registered=0,held=0;
  const norm=s=>String(s||'').normalize('NFKC').replace(/[\s\u3000]+/g,'').toLowerCase();
  for(const item of pending){
    if(points.some(p=>norm(p.name)===norm(item.name))){unmatchedOpponents=unmatchedOpponents.filter(x=>x!==item);continue;}
    try{
      const q=encodeURIComponent(item.name+' 愛知県 サッカー');
      const response = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=jp&q=' + q,{headers:{'Accept':'application/json'}});
      if(!response.ok)throw new Error('Geocoding HTTP '+response.status);
      const results=await response.json(); const target=norm(item.name);
      const candidate=results.find(x=>norm(x.display_name||'').includes(target)&&Number.isFinite(Number(x.lat))&&Number.isFinite(Number(x.lon)));
      if(!candidate){held++;await new Promise(resolve=>setTimeout(resolve,1100));continue;}
      const p=addPoint(item.name,Number(candidate.lat),Number(candidate.lon),{
        silent:true,
        note:'位置初期登録候補（要公式確認）：'+String(candidate.display_name||'').slice(0,180),
        matches:(item.matches||[]).map(m=>({...m,matchType:'external'}))
      });
      if(p){registered++;unmatchedOpponents=unmatchedOpponents.filter(x=>x!==item);}
    }catch(e){held++;console.warn('チーム位置の自動初期登録を保留:',item.name,e);}
    await new Promise(resolve=>setTimeout(resolve,1100));
  }
  await saveUnmatchedOpponents();
  if(registered){await persist();renderList();updateGuide();toast('未登録チーム '+registered+'件を位置候補付きで初期登録しました');}
  console.info('未登録チーム位置バッチ:',{registered,held,remaining:unmatchedOpponents.length});
  if(held)console.warn('位置を特定できず保留したチーム:',unmatchedOpponents.map(x=>x.name));
}
// rows: array of arrays (raw cell values). Auto-detects header row & shape, then imports.
function importRows(rows){
  const __started=performance.now();
  try{return importRowsImpl(rows);}
  finally{console.info('[SIRIUS DATA PERF]',{
    処理:'試合CSV取込(importRows)',
    totalMs:Math.round((performance.now()-__started)*10)/10,
    rows:Array.isArray(rows)?rows.length:0,
    teams:Array.isArray(points)?points.length:0
  });}
}
function importRowsImpl(rows){
  // find a plausible header row within the first 15 rows
  let headerIdx = -1, header = null;
  const maxScan = Math.min(rows.length, 15);
  for(let i=0;i<maxScan;i++){
    const row = (rows[i]||[]).map(c=>String(c==null?'':c).trim());
    if(row.includes('日付') && row.includes('FC名')){ headerIdx = i; header = row; break; }
    if((row.includes('name') || row.includes('名称')) && (row.includes('lat') || row.includes('緯度'))){ headerIdx = i; header = row; break; }
    if((row.includes('team') || row.includes('チーム名')) && (row.includes('date') || row.includes('日付')) && row.includes('score')){ headerIdx = i; header = row; break; }
  }
  if(headerIdx === -1){
    toast('ファイルの列構成を認識できませんでした');
    return;
  }
  const col = name => header.indexOf(name);

  if(header.includes('日付') && header.includes('FC名')){
    console.info('MATCH_CSV_IMPORT_DIAG_v2',{
      rowCount:rows.length,headerIndex:headerIdx,placeColumnIndex:header.indexOf('場所'),
      header,firstDataRow:rows[headerIdx+1]||null
    });
    // 元シート形式: 日付,開始時間,終了時間,場所,引率,TM名,カテゴリ,自チームスコア,相手チームスコア,得失点,勝敗,相手チーム名,備考,FC名
    const iDate=col('日付'), iCat=col('カテゴリ'), iMy=col('自チームスコア'), iOpp=col('相手チームスコア'), iRes=col('勝敗'), iTeam=col('FC名'), iPlace=col('場所');
    let added=0, dup=0, noTeam=0, venueRows=0, venueLinked=0; const unmatched = new Set(); const touched = new Set();
    const unmatchedPlaces = new Set();
    const phaseMs={existingKeyBuild:0,groundUpsert:0,teamLookup:0,duplicateCheck:0,matchInsert:0,markerRefresh:0,renderList:0,persist:0};
    const addPhase=(name,started)=>{phaseMs[name]+=performance.now()-started;};
    const keyBuildStarted=performance.now();
    const existingKeys = new Set();
    points.forEach(p=> (p.matches||[]).forEach(m=> existingKeys.add(matchKey(p.id, m, !!m.opponentTeamName))));
    const initialExistingKeyCount=existingKeys.size;
    addPhase('existingKeyBuild',keyBuildStarted);
    for(let i=headerIdx+1;i<rows.length;i++){
      const r = rows[i]||[];
      if(r.every(c=> c===undefined || c===null || String(c).trim()==='')) continue;
      const teamRaw = String(r[iTeam]==null?'':r[iTeam]).trim();
      if(!teamRaw) continue;
      const date = normalizeDateStr(String(r[iDate]==null?'':r[iDate]));
      const category = String(r[iCat]==null?'':r[iCat]).trim();
      const my = String(r[iMy]==null?'':r[iMy]).trim();
      const opp = String(r[iOpp]==null?'':r[iOpp]).trim();
      const score = (my!=='' && opp!=='') ? `${my}-${opp}` : '';
      const resultRaw = String(r[iRes]==null?'':r[iRes]).trim();
      const result = RESULT_MAP[resultRaw] || resultRaw;

      // 会場履歴はチーム区分に依存しないため、SIRIUS内対戦の判定より先に登録する。
      // FC名がSIRIUSチーム名であっても、会場履歴を取りこぼさない。
      if(iPlace>=0){
        const groundStarted=performance.now();
        const place = String(r[iPlace]==null?'':r[iPlace]).trim();
        if(place){
          venueRows++;
          const opponentNameIndex = col('相手チーム名');
          const venueOpponent = opponentNameIndex>=0
            ? String(r[opponentNameIndex]==null?'':r[opponentNameIndex]).trim()
            : '';
          const ok = upsertGroundMatch(place, {
            date, category, opponent: venueOpponent || teamRaw, score, result
          });
          if(ok) venueLinked++; else unmatchedPlaces.add(place);
        }
        addPhase('groundUpsert',groundStarted);
      }

      // 旧形式にSIRIUSチーム名が含まれる場合、対外チームとして登録しない。
      // 両側がSIRIUS内チームなら内部対戦として保存し、片側の区分が不明なら保留する。
      if(isSiriusTeamName(teamRaw)){
        if(isSiriusTeamName(opp)){
          upsertInternalMatch({team:opp,siriusTeam:teamRaw,date,category,score,pkScore:'',result});
        } else {
          console.warn('旧形式のSIRIUSチーム記録はチーム区分を確認できないため、対外戦績から除外:', teamRaw, date, category);
        }
        continue;
      }

      const teamLookupStarted=performance.now();
      const p = findTeamPointForImport(teamRaw);
      addPhase('teamLookup',teamLookupStarted);
      if(!p){ noTeam++; unmatched.add(teamRaw); queueUnmatchedOpponent(teamRaw, {date, category, score, result, siriusTeam}, unmatchedOpponentIndex); continue; }
      const match = {date, category, score, result, place:iPlace>=0?String(r[iPlace]||'').trim():'', opponentTeamName:teamRaw};
      const duplicateStarted=performance.now();
      const isDuplicate=hasMatchKey(existingKeys, p.id, match);
      addPhase('duplicateCheck',duplicateStarted);
      if(isDuplicate){ dup++; continue; }
      const insertStarted=performance.now();
      addMatch(p.id, match, {silent:true});
      existingKeys.add(matchKey(p.id, match, true));
      addPhase('matchInsert',insertStarted);
      touched.add(p.id);
      added++;
    }
    const markerStarted=performance.now();
    touched.forEach(id=>{ const p = points.find(pp=>pp.id===id); if(p) refreshMarkerVisual(p); });
    refreshGroundMarkers();
    addPhase('markerRefresh',markerStarted);
    let renderStarted=performance.now();
    renderList();
    addPhase('renderList',renderStarted);
    const persistStarted=performance.now();
    persist();
    addPhase('persist',persistStarted);
    // 未登録チームは保留キューへ保存するだけにし、初期化直後の大量ジオコーディングは行わない。
    void saveUnmatchedOpponents();
    console.info('[SIRIUS DATA PERF] 試合CSV取込内訳',{
      schema:'legacy',rows:rows.length-headerIdx-1,initialExistingKeys:initialExistingKeyCount,touchedTeams:touched.size,
      added,dup,noTeam,venueRows,venueLinked,unmatchedVenues:unmatchedPlaces.size,
      ...Object.fromEntries(Object.entries(phaseMs).map(([key,value])=>[key,Math.round(value*10)/10]))
    });
    let msg = `戦績 ${added}件登録`;
    if(dup) msg += `／重複${dup}件スキップ`;
    if(noTeam) msg += `／該当チーム無し${noTeam}件`;
    if(unmatchedPlaces.size) msg += `／未登録グラウンド${unmatchedPlaces.size}件`;
    toast(msg);
    if(unmatched.size) console.warn('未マッチのチーム名:', [...unmatched]);
    if(unmatchedPlaces.size) console.warn('座標未登録のグラウンド:', [...unmatchedPlaces]);
    return;
  }

  if((header.includes('team') || header.includes('チーム名')) && (header.includes('date') || header.includes('日付'))){
    // シンプル形式: team,date,category,score,result + optional siriusTeam,pkScore,matchType
    const iTeam = col('team')>=0?col('team'):col('チーム名');
    const iDate = col('date')>=0?col('date'):col('日付');
    const iCat = col('category')>=0?col('category'):col('カテゴリ');
    const iScore = col('score')>=0?col('score'):col('スコア');
    const iRes = col('result')>=0?col('result'):col('結果');
    const iSiriusTeam = col('siriusTeam');
    const iPkScore = col('pkScore');
    const iMatchType = col('matchType')>=0?col('matchType'):col('試合区分');
    const iPlace = ['place','venue','ground','場所','会場','グラウンド','試合会場','会場名'].map(k=>col(k)).find(i=>i>=0) ?? -1;
    let added=0, dup=0, noTeam=0, internalAdded=0, internalDup=0, venueRows=0, venueLinked=0, scannedRows=0, skippedNoTeam=0;
    const simpleImportStarted=performance.now();
    const phaseMs={rowNormalize:0,venueAudit:0,existingKeyBuild:0,groundUpsert:0,teamLookup:0,duplicateCheck:0,matchInsert:0,internalMatch:0,unmatchedQueue:0,markerRefresh:0,renderList:0,persist:0};
    const addSimplePhase=(name,started)=>{phaseMs[name]+=performance.now()-started;};    const unmatched = new Set(), unmatchedPlaces = new Set();
    const venueNameStats = new Map();
    const touched = new Set();
    const existingKeys = new Set();
    const findTeamPointForImport = createTeamPointLookup();
    const unmatchedOpponentIndex = new Map();
    unmatchedOpponents.forEach(item=>{const name=String(item.name||'').trim();if(name&&!unmatchedOpponentIndex.has(name))unmatchedOpponentIndex.set(name,item);});
    console.info('MATCH_CSV_SIMPLE_SCHEMA_DIAG_v1',{headerIndex:headerIdx,header,columns:{team:iTeam,date:iDate,place:iPlace,category:iCat,score:iScore,result:iRes,siriusTeam:iSiriusTeam},rowCount:rows.length,firstRows:rows.slice(headerIdx+1,headerIdx+4)});
    const existingKeyStarted=performance.now();
    points.forEach(p=> (p.matches||[]).forEach(m=> existingKeys.add(matchKey(p.id, m, !!m.opponentTeamName))));
    const initialExistingKeyCount=existingKeys.size;
    addSimplePhase('existingKeyBuild',existingKeyStarted);
    for(let i=headerIdx+1;i<rows.length;i++){
      const r = rows[i]||[];
      if(r.every(c=> c===undefined || c===null || String(c).trim()==='')) continue;
      scannedRows++;
      const normalizeStarted=performance.now();
      const teamRaw = String(r[iTeam]==null?'':r[iTeam]).trim();
      const date = normalizeDateStr(String(r[iDate]==null?'':r[iDate]));
      const category = String(iCat>=0 && r[iCat]!=null?r[iCat]:'').trim();
      const score = String(iScore>=0 && r[iScore]!=null?r[iScore]:'').trim();
      const resultRaw = String(iRes>=0 && r[iRes]!=null?r[iRes]:'').trim();
      const result = RESULT_MAP[resultRaw] || resultRaw;
      const siriusTeam = String(iSiriusTeam>=0 && r[iSiriusTeam]!=null?r[iSiriusTeam]:'').trim();
      const pkScore = String(iPkScore>=0 && r[iPkScore]!=null?r[iPkScore]:'').trim();
      const matchTypeRaw = String(iMatchType>=0 && r[iMatchType]!=null?r[iMatchType]:'').trim().toLowerCase();
      const place = String(iPlace>=0 && r[iPlace]!=null?r[iPlace]:'').trim();
      addSimplePhase('rowNormalize',normalizeStarted);
      // 会場名ごとの出現件数とマスター照合先を記録（診断専用・データ変更なし）。
      if(place){
        const venueAuditStarted=performance.now();
        const canonicalGround = typeof resolveGroundName==='function' ? resolveGroundName(place) : null;
        const venueStat = venueNameStats.get(place) || {rows:0,canonicalGround:canonicalGround||'',matchedRows:0,unmatchedRows:0};
        venueStat.rows++;
        if(canonicalGround){ venueStat.canonicalGround=canonicalGround; venueStat.matchedRows++; }
        else venueStat.unmatchedRows++;
        venueNameStats.set(place,venueStat);
        addSimplePhase('venueAudit',venueAuditStarted);
      }
      // 会場列を先に処理し、チーム名が空欄の行でも履歴を取りこぼさない。
      if(place){
        venueRows++;
        const venueOpponent = teamRaw || siriusTeam || '対戦相手未記載';
        const groundStarted=performance.now();
        const ok = upsertGroundMatch(place,{date,category,opponent:venueOpponent,score,result});
        addSimplePhase('groundUpsert',groundStarted);
        if(ok) venueLinked++; else unmatchedPlaces.add(place);
      }
      if(!teamRaw){ skippedNoTeam++; continue; }
      const internalCheckStarted=performance.now();
      const isInternal = matchTypeRaw==='internal' || matchTypeRaw==='チーム内' ||
        (isSiriusTeamName(teamRaw) && isSiriusTeamName(siriusTeam));
      addSimplePhase('internalMatch',internalCheckStarted);
      if(isInternal){
        const insertStarted=performance.now();
        const inserted=upsertInternalMatch({team:teamRaw,siriusTeam:siriusTeam,date,category,score,pkScore,result});
        addSimplePhase('matchInsert',insertStarted);
        if(inserted) internalAdded++; else internalDup++;
        continue;
      }
      if(isSiriusTeamName(teamRaw)){
        console.warn('SIRIUSチーム名ですが相手側チーム区分が不明なため、対外戦績から除外:', teamRaw, date, category);
        continue;
      }
      const teamLookupStarted=performance.now();
      const p = findTeamPointForImport(teamRaw);
      addSimplePhase('teamLookup',teamLookupStarted);
      if(!p){
        noTeam++; unmatched.add(teamRaw);
        const unmatchedStarted=performance.now();
        queueUnmatchedOpponent(teamRaw, {date, category, score, result, siriusTeam:(typeof siriusTeam !== 'undefined' ? siriusTeam : '')},unmatchedOpponentIndex);
        addSimplePhase('unmatchedQueue',unmatchedStarted);
        continue;
      }
      const match = {date, category, score, result, siriusTeam, pkScore, matchType:'external', opponentTeamName:teamRaw, place};
      const duplicateStarted=performance.now();
      const isDuplicate=hasMatchKey(existingKeys, p.id, match);
      let existing=null;
      if(isDuplicate){
        // 既存戦績に会場列が後から追加された場合、会場名だけを補完する。
        existing=(p.matches||[]).find(m=>matchKey(p.id,m,!!m.opponentTeamName)===matchKey(p.id,match,true));
        if(existing && place && !existing.place) existing.place=place;
      }
      addSimplePhase('duplicateCheck',duplicateStarted);
      if(isDuplicate){ dup++; continue; }
      const insertStarted=performance.now();
      addMatch(p.id, match, {silent:true});
      existingKeys.add(matchKey(p.id, match, true));
      addSimplePhase('matchInsert',insertStarted);
      touched.add(p.id);
      added++;
    }
    const markerStarted=performance.now();
    touched.forEach(id=>{ const p = points.find(pp=>pp.id===id); if(p) refreshMarkerVisual(p); });
    addSimplePhase('markerRefresh',markerStarted);
    const renderStarted=performance.now();
    renderList();
    addSimplePhase('renderList',renderStarted);
    const persistStarted=performance.now();
    persist();
    addSimplePhase('persist',persistStarted);
    void saveUnmatchedOpponents().then(()=>autoRegisterUnmatchedOpponentsBatch());
    const venueNameReport=[...venueNameStats.entries()].map(([name,stat])=>({name,rows:stat.rows,canonicalGround:stat.canonicalGround,matchedRows:stat.matchedRows,unmatchedRows:stat.unmatchedRows,status:stat.unmatchedRows===0?'matched':stat.matchedRows===0?'unmatched':'mixed'})).sort((a,b)=>b.rows-a.rows||a.name.localeCompare(b.name,'ja'));
    const venueAudit={scannedRows,skippedNoTeam,placeColumnIndex:iPlace,venueRows,venueLinked,uniqueVenueNames:venueNameReport.length,matchedUniqueVenueNames:venueNameReport.filter(x=>x.status==='matched').length,unmatchedUniqueVenueNames:venueNameReport.filter(x=>x.status!=='matched').length,unmatchedVenueCount:unmatchedPlaces.size,unmatchedVenueNames:[...unmatchedPlaces],venueNameReport};
    // ブラウザConsoleから全会場名・出現件数・照合先をコピーできるようにする。読み取り専用。
    window.SIRIUS_GROUND_VENUE_AUDIT=venueAudit;
    console.info('GROUND_HISTORY_IMPORT_DIAG_SIMPLE_v3',venueAudit);
    let msg = `対外戦績 ${added}件登録`;
    if(dup) msg += `／重複${dup}件スキップ`;
    if(internalAdded || internalDup) msg += `／チーム内対戦 ${internalAdded}件追加・重複${internalDup}件`;
    if(noTeam) msg += `／該当チーム無し${noTeam}件`;
    toast(msg);
    if(unmatched.size) console.warn('未マッチのチーム名:', [...unmatched]);
    const phaseTotal=Object.values(phaseMs).reduce((sum,value)=>sum+value,0);
    console.info('[SIRIUS DATA PERF] 試合CSV取込内訳',{
      schema:'simple',rows:scannedRows,initialExistingKeys:initialExistingKeyCount,touchedTeams:touched.size,
      added,dup,noTeam,internalAdded,internalDup,skippedNoTeam,venueRows,venueLinked,unmatchedVenues:unmatchedPlaces.size,
      ...Object.fromEntries(Object.entries(phaseMs).map(([key,value])=>[key,Math.round(value*10)/10])),
      measuredMs:Math.round(phaseTotal*10)/10,
      otherMs:Math.round(Math.max(0,performance.now()-simpleImportStarted-phaseTotal)*10)/10
    });
    return;
  }
  // 拠点形式: name/名称, lat/緯度, lng/経度, note/メモ, url/リンク
  {
    const iName = col('name')>=0?col('name'):col('名称');
    const iLat = col('lat')>=0?col('lat'):col('緯度');
    const iLng = col('lng')>=0?col('lng'):col('経度');
    const iNote = col('note')>=0?col('note'):col('メモ');
    const iUrl = col('url')>=0?col('url'):(col('リンク')>=0?col('リンク'):col('link'));
    let added=0, updated=0;
    for(let i=headerIdx+1;i<rows.length;i++){
      const r = rows[i]||[];
      if(r.every(c=> c===undefined || c===null || String(c).trim()==='')) continue;
      const name = String(r[iName]==null?'':r[iName]).trim();
      if(!name) continue;
      const lat = Number(r[iLat]), lng = Number(r[iLng]);
      if(Number.isNaN(lat) || Number.isNaN(lng)) continue;
      const note = iNote>=0 ? String(r[iNote]==null?'':r[iNote]).trim() : '';
      const url = iUrl>=0 ? String(r[iUrl]==null?'':r[iUrl]).trim() : '';
      const existing = points.find(pp=>pp.name.trim()===name);
      if(existing){
        existing.lat = lat; existing.lng = lng;
        if(note) existing.note = note;
        if(url) existing.url = url;
        refreshMarkerVisual(existing);
        const marker = markers[existing.id];
        if(marker) marker.setLatLng([lat,lng]);
        updated++;
      } else {
        addPoint(name, lat, lng, {note, url, silent:true});
        added++;
      }
    }
    renderList();
    persist();
    toast(`拠点 追加${added}件／更新${updated}件`);
  }
}

/* ---------------- list rendering ---------------- */
function buildPointCard(p){
  const card = document.createElement('div');
  card.className = 'point-card' + (p.id===selectedId ? ' selected' : '');
  const matches = matchesForGrade(p.matches);
  const s = recordSummary(matches);
  const isOpen = expandedEdit.has(p.id);

  const matchRowsHtml = matches.length
    ? matches.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(m=>`
        <div class="match-row">
          <span>${escapeHtml(m.date||'')}${m.category ? ' ' + escapeHtml(m.category) : ''}</span>
          <span class="mscore">${escapeHtml(m.score||'')}</span>
          <span class="mresult">${escapeHtml(m.result||'')}</span>
          <button class="btn btn-ghost btn-sm" data-act="delmatch" data-mid="${m.id}" title="削除">✕</button>
        </div>`).join('')
    : '<div class="match-empty">戦績はまだ登録されていません</div>';

  const v = teamVisual(matches);
  const swatchHtml = v.skull
    ? `<span class="swatch" style="background:#1F2933;display:flex;align-items:center;justify-content:center;font-size:7px;">💀</span>`
    : `<span class="swatch" style="background:${v.color};"></span>`;
  const badgeHtml = matches.length
    ? `<span class="badge">${s.win}勝${s.draw}分${s.lose}敗${v.rate!==null ? ` ${Math.round(v.rate)}%` : ''}</span>`
    : '';

  card.innerHTML = `
    <div class="point-head" data-act="select">
      ${swatchHtml}
      <span class="point-name">${escapeHtml(p.name)}</span>
      ${badgeHtml}
      <button class="btn btn-ghost btn-sm" data-act="edit" title="編集">✎</button>
      <button class="btn btn-ghost btn-sm" data-act="del" title="削除">✕</button>
    </div>
    <div class="point-coords">${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}</div>
    ${p.note ? `<div class="point-coords" style="padding-top:0;">${escapeHtml(p.note)}</div>` : ''}
    <div class="point-edit${isOpen ? ' open' : ''}" data-edit>
      <div class="row">
        <input type="text" data-f="name" value="${escapeHtml(p.name)}">
      </div>
      <div class="row">
        <input type="number" step="any" data-f="lat" value="${p.lat}">
        <input type="number" step="any" data-f="lng" value="${p.lng}">
      </div>
      <div class="row">
        <input type="text" data-f="note" value="${escapeHtml(p.note||'')}" placeholder="所在地・精度メモ">
      </div>
      <div class="row">
        <input type="text" data-f="url" value="${escapeHtml(p.url||'')}" placeholder="チーム紹介ページURL（公式サイト/Instagram等）">
      </div>
      <div class="row">
        <button class="btn btn-primary btn-sm" data-act="save">保存</button>
      </div>

      <div class="match-section">
        <div class="section-title">戦績（${escapeHtml(GRADE_LABELS[currentGrade]||currentGrade)}のみ表示中）</div>
        <div class="match-list">${matchRowsHtml}</div>
        <div class="row">
          <input type="text" data-f="mdate" placeholder="日付 例)2026-05-10">
          <select data-f="mcat">
            ${GRADE_OPTIONS.map(g=>`<option value="${g}"${g===currentGrade?' selected':''}>${g}（${GRADE_LABELS[g]}）</option>`).join('')}
            <option value="その他">その他</option>
          </select>
        </div>
        <div class="row">
          <input type="text" data-f="mscore" placeholder="スコア 例)3-1">
          <select data-f="mresult">
            <option value="勝">勝</option>
            <option value="分">分</option>
            <option value="敗">敗</option>
          </select>
        </div>
        <div class="row">
          <button class="btn btn-sm btn-block" data-act="addmatch">戦績を追加</button>
        </div>
      </div>
    </div>
  `;

  card.querySelector('[data-act="select"]').addEventListener('click', (e)=>{
    if(e.target.closest('button')) return;
    selectPoint(p.id);
  });
  card.querySelector('[data-act="del"]').addEventListener('click', (e)=>{
    e.stopPropagation();
    removePoint(p.id);
  });
  card.querySelector('[data-act="edit"]').addEventListener('click', (e)=>{
    e.stopPropagation();
    if(expandedEdit.has(p.id)) expandedEdit.delete(p.id); else expandedEdit.add(p.id);
    renderList();
  });
  card.querySelector('[data-act="save"]').addEventListener('click', (e)=>{
    e.stopPropagation();
    const name = card.querySelector('[data-f="name"]').value;
    const lat = card.querySelector('[data-f="lat"]').value;
    const lng = card.querySelector('[data-f="lng"]').value;
    const note = card.querySelector('[data-f="note"]').value;
    const url = card.querySelector('[data-f="url"]').value;
    updatePoint(p.id, {name, lat, lng, note, url});
    toast('更新しました');
  });
  card.querySelectorAll('[data-act="delmatch"]').forEach(btn=>{
    btn.addEventListener('click', (e)=>{
      e.stopPropagation();
      removeMatch(p.id, btn.dataset.mid);
    });
  });
  const addMatchBtn = card.querySelector('[data-act="addmatch"]');
  if(addMatchBtn){
    addMatchBtn.addEventListener('click', (e)=>{
      e.stopPropagation();
      const date = card.querySelector('[data-f="mdate"]').value.trim();
      const category = card.querySelector('[data-f="mcat"]').value;
      const score = card.querySelector('[data-f="mscore"]').value.trim();
      const result = card.querySelector('[data-f="mresult"]').value;
      if(!date && !score){ toast('日付かスコアを入力してください'); return; }
      expandedEdit.add(p.id);
      addMatch(p.id, {date, category, score, result});
      toast('戦績を追加しました');
    });
  }

  return card;
}

function getRankedTeams(){
  const withData = points
    .filter(p => matchesForGrade(p.matches).length > 0)
    .map(p => {
      const v = teamVisual(p.matches);
      const s = recordSummary(p.matches);
      const loseRate = s.total ? (s.lose / s.total) * 100 : 0;
      return { p, v, s, loseRate };
    });

  const topWin = [...withData]
    .sort((a,b)=> b.v.rate - a.v.rate || b.s.win - a.s.win)
    .slice(0,3)
    .map(x=>x.p);

  const topWinIds = new Set(topWin.map(p=>p.id));

  const topLose = [...withData]
    .filter(x=> !topWinIds.has(x.p.id))
    .sort((a,b)=> b.loseRate - a.loseRate || b.s.lose - a.s.lose)
    .slice(0,3)
    .map(x=>x.p);

  return { topWin, topLose };
}

function renderList(){
  applyTeamFilter();
  const countLabel = document.getElementById('countLabel');
  if(countLabel) countLabel.textContent = `${points.length} 地点 ｜ ${GRADE_LABELS[currentGrade]||currentGrade}`;
}

function downloadFile(filename, content, mime){
  const blob = new Blob([content], {type: mime});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}


/* ---------------- Read-only data audit (no writes, no geocoding) ---------------- */
window.runSiriusReadOnlyAudit = async function(){
  const report = {
    generatedAt: new Date().toISOString(),
    mode: 'READ_ONLY',
    pointsCount: Array.isArray(points) ? points.length : null,
    groundsCount: typeof grounds !== 'undefined' ? Object.keys(grounds).length : null,
    unmatchedQueue: { uniqueNames: 0, sampleRecords: 0, samples: [] },
    sheet: { totalRows: 0, teamRows: 0, matchedRows: 0, unmatchedRows: 0, uniqueTeamNames: 0, uniqueUnmatchedNames: 0, unmatchedNameSamples: [], venueRows: 0, unmatchedVenueRows: 0, uniqueUnmatchedVenues: 0, unmatchedVenueSamples: [] },
    selectedFilter: {
      season: typeof currentSeason !== 'undefined' ? currentSeason : null,
      grade: typeof currentGrade !== 'undefined' ? currentGrade : null,
      groundsWithAnyMatches: null,
      groundsWithSelectedSeasonGradeMatches: null
    }
  };
  try{
    const rawQueue = JSON.parse(localStorage.getItem(UNMATCHED_OPPONENTS_STORAGE_KEY) || '[]');
    const queue = Array.isArray(rawQueue) ? rawQueue : [];
    report.unmatchedQueue.uniqueNames = queue.length;
    report.unmatchedQueue.sampleRecords = queue.reduce((n,x)=>n+(Array.isArray(x.matches)?x.matches.length:0),0);
    report.unmatchedQueue.samples = queue.slice(0,20).map(x=>({
      name:String(x.name||''),
      sampleCount:Array.isArray(x.matches)?x.matches.length:0,
      examples:(Array.isArray(x.matches)?x.matches:[]).slice(0,2).map(m=>({date:m.date||'',category:m.category||'',score:m.score||''}))
    }));
  }catch(e){ report.unmatchedQueue.error = String(e); }

  if(typeof grounds !== 'undefined'){
    const glist = Object.values(grounds);
    report.selectedFilter.groundsWithAnyMatches = glist.filter(g=>(g.matches||[]).length>0).length;
    report.selectedFilter.groundsWithSelectedSeasonGradeMatches = glist.filter(g=>
      typeof matchesForGrade === 'function' && matchesForGrade(g.matches).length>0
    ).length;
  }

  const response = await fetch(ALL_GRADES_CSV_URL,{cache:'no-store'});
  if(!response.ok) throw new Error('Google Sheets CSV HTTP '+response.status);
  const rows = parseCSV(await response.text());
  report.sheet.totalRows = Math.max(0,rows.length-1);
  const norm = value => String(value||'').normalize('NFKC').replace(/[\s\u3000]+/g,'').toLowerCase();
  const findHeader = (names, headers) => names.map(n=>headers.indexOf(n)).find(i=>i>=0);
  const headerIndex = rows.findIndex(row =>
    (row.includes('日付') && row.includes('FC名')) ||
    ((row.includes('team') || row.includes('チーム名')) && (row.includes('date') || row.includes('日付')))
  );
  if(headerIndex<0) throw new Error('監査対象のヘッダー行を特定できません');
  const header = rows[headerIndex].map(v=>String(v||'').trim());
  const isLegacy = header.includes('日付') && header.includes('FC名');
  const teamIndex = isLegacy ? header.indexOf('FC名') : findHeader(['team','チーム名'],header);
  const dateIndex = isLegacy ? header.indexOf('日付') : findHeader(['date','日付'],header);
  const categoryIndex = isLegacy ? header.indexOf('カテゴリ') : findHeader(['category','カテゴリ'],header);
  const venueIndex = isLegacy ? header.indexOf('場所') : findHeader(['place','venue','ground','場所','会場','グラウンド'],header);
  const teams = new Set(), unmatched = new Map(), venues = new Map();
  for(let i=headerIndex+1;i<rows.length;i++){
    const row=rows[i]||[];
    if(row.every(v=>String(v||'').trim()==='')) continue;
    const name=String(row[teamIndex]||'').trim();
    if(!name) continue;
    if(typeof isSiriusTeamName==='function' && isSiriusTeamName(name)) continue;
    report.sheet.teamRows++;
    teams.add(name);
    if(typeof findTeamPoint==='function' && findTeamPoint(name)) report.sheet.matchedRows++;
    else{
      report.sheet.unmatchedRows++;
      if(!unmatched.has(name)) unmatched.set(name,{name,count:0,examples:[]});
      const item=unmatched.get(name); item.count++;
      if(item.examples.length<3) item.examples.push({
        date:dateIndex>=0?String(row[dateIndex]||''):'',
        category:categoryIndex>=0?String(row[categoryIndex]||''):'',
        rowNumber:i+1
      });
    }
    if(venueIndex>=0){
      const venue=String(row[venueIndex]||'').trim();
      if(venue){
        report.sheet.venueRows++;
        const known=typeof grounds!=='undefined' && Object.keys(grounds).includes(venue);
        if(!known){
          if(!venues.has(venue)) venues.set(venue,{name:venue,count:0,examples:[]});
          const item=venues.get(venue); item.count++;
          if(item.examples.length<3) item.examples.push({date:dateIndex>=0?String(row[dateIndex]||''):'',team:name,rowNumber:i+1});
        }
      }
    }
  }
  report.sheet.uniqueTeamNames=teams.size;
  report.sheet.uniqueUnmatchedNames=unmatched.size;
  report.sheet.unmatchedNameSamples=[...unmatched.values()].sort((a,b)=>b.count-a.count).slice(0,30);
  report.sheet.unmatchedVenueRows=[...venues.values()].reduce((n,x)=>n+x.count,0);
  report.sheet.uniqueUnmatchedVenues=venues.size;
  report.sheet.unmatchedVenueSamples=[...venues.values()].sort((a,b)=>b.count-a.count).slice(0,30);
  console.group('FC SIRIUS 読み取り専用監査');
  console.log('概要',report);
  console.table(report.sheet.unmatchedNameSamples);
  console.table(report.sheet.unmatchedVenueSamples);
  console.groupEnd();
  try{
    const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a'); a.href=url; a.download='sirius-readonly-audit-'+new Date().toISOString().slice(0,10)+'.json';
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    console.info('監査JSONをダウンロードしました。データ変更・登録・ジオコーディングは実行していません。');
  }catch(e){ console.warn('監査JSONのダウンロードに失敗しました。概要はコンソールを確認してください。',e); }
  return report;
};
console.info('読み取り専用監査を利用できます。ブラウザ開発者ツールのConsoleで runSiriusReadOnlyAudit() を実行してください。');
