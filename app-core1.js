
if(typeof L === 'undefined'){
  document.body.innerHTML = '<div class="load-error">地図ライブラリ(Leaflet)の読み込みに失敗しました。通信環境をご確認のうえ、再読み込みしてください。</div>';
  throw new Error('Leaflet failed to load from CDN');
}

/* ---------------- grade filter (学年別表示) ---------------- */
const GRADE_OPTIONS = ['U-6','U-7','U-8','U-9','U-10','U-11','U-12'];
const GRADE_LABELS = {
  'U-6':'園児(年少〜年長)', 'U-7':'1年生', 'U-8':'2年生', 'U-9':'3年生',
  'U-10':'4年生', 'U-11':'5年生', 'U-12':'6年生',
};
const GRADE_STORAGE_KEY = 'fcsirius_grade';
const YEAR_STORAGE_KEY = 'fcsirius_season_year';

// 年度は4月1日始まり。日付が取れない試合は、選択年度の集計対象に含めない。
function currentSeasonYear(date = new Date()){
  return date.getFullYear() - (date.getMonth() < 3 ? 1 : 0);
}
function loadSavedSeasonYear(){
  try{
    const saved = Number(localStorage.getItem(YEAR_STORAGE_KEY));
    return Number.isInteger(saved) && saved >= 2000 && saved <= 2100 ? saved : currentSeasonYear();
  }catch(e){ return currentSeasonYear(); }
}
function saveSeasonYear(year){
  try{ localStorage.setItem(YEAR_STORAGE_KEY, String(year)); }catch(e){ /* ignore */ }
}
function matchSeasonYear(match){
  const value = String(match && match.date || '').trim();
  if(!value) return null;
  const m = value.match(/^([0-9]{4})[^0-9]?([0-9]{1,2})[^0-9]?([0-9]{1,2})/);
  if(!m) return null;
  const year = Number(m[1]), month = Number(m[2]), day = Number(m[3]);
  const date = new Date(year, month - 1, day);
  if(date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return year - (month < 4 ? 1 : 0);
}
let currentSeason = loadSavedSeasonYear();
function matchesInSelectedSeason(match){
  return matchSeasonYear(match) === currentSeason;
}

function loadSavedGrade(){
  try{
    const g = localStorage.getItem(GRADE_STORAGE_KEY);
    return GRADE_OPTIONS.includes(g) ? g : 'U-7';
  }catch(e){ return 'U-7'; }
}
function saveGrade(g){
  try{ localStorage.setItem(GRADE_STORAGE_KEY, g); }catch(e){ /* ignore */ }
}
let currentGrade = loadSavedGrade();
let showOtherGrades = false;

function matchesForGrade(matches){
  return (matches||[]).filter(m => matchesInSelectedSeason(m) && m.matchType !== 'internal' && (m.category||'').trim() === currentGrade);
}
function matchesForOtherGrades(matches){
  return (matches||[]).filter(m => {
    const c = (m.category||'').trim();
    return matchesInSelectedSeason(m) && m.matchType !== 'internal' && c && c !== currentGrade && GRADE_OPTIONS.includes(c);
  });
}
function hasAnyMatch(matches){
  return (matches||[]).some(m => matchesInSelectedSeason(m) && m.matchType !== 'internal' && GRADE_OPTIONS.includes((m.category||'').trim()));
}
function gradeSummary(matches, grade){
  const filtered=(matches||[]).filter(m=>matchesInSelectedSeason(m) && m.matchType !== 'internal' && (m.category||'').trim()===grade);
  const s={win:0,draw:0,lose:0,total:filtered.length};
  filtered.forEach(m=>{if(m.result==='勝')s.win++;else if(m.result==='分')s.draw++;else if(m.result==='敗')s.lose++;});
  return s;
}

/* ---------------- state ---------------- */
let points = [];        // {id, name, lat, lng}
let internalMatches = []; // SIRIUS内のA/B/C等の対戦。対外戦績・地図マーカー集計からは分離
let markers = {};        // id -> leaflet marker
let nextId = 1;
let clickModeOn = false;
let selectedId = null;
let expandedEdit = new Set();
const STORAGE_KEY = 'gsi_plotter_points';

/* ---------------- map setup ---------------- */
const map = L.map('map', { zoomControl: true }).setView([35.15, 137.03], 10); // Aichi default

const tileDefs = {
  std:   { url: 'https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png', maxZoom: 18, attribution: null },
  pale:  { url: 'https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', maxZoom: 18, attribution: null },
  photo: { url: 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg', maxZoom: 18, attribution: null },
  blank: { url: 'https://cyberjapandata.gsi.go.jp/xyz/blank/{z}/{x}/{y}.png', maxZoom: 18, attribution: null },
};
const gsiAttribution = '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>（国土地理院）';

function makeTileLayer(key){
  const def = tileDefs[key];
  return L.tileLayer(def.url, { maxZoom: def.maxZoom, attribution: def.attribution || gsiAttribution });
}

let currentTile = makeTileLayer('pale').addTo(map);

/* ---------------- grounds (試合会場) ---------------- */
// Google Sheets の「grounds」タブをグラウンドマスタとして利用。
// GROUND_COORDS は廃止し、地図上のグラウンド情報はこのシートを唯一の参照元とする。
const GROUNDS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTEA-Qh6qyA6ODIbsqqYmWh7AfABhhpJbpXLi571XVoj86uHFJaWgDYt3vbVKOm9gO3Y9i5Vxjqesub/pub?gid=1698737875&single=true&output=csv';

// 公式・自治体等で確認できたグラウンド情報の補完。
// Google Sheetsのgroundsマスタを置き換えず、確認済みの項目だけを上書き補完する。
const GROUND_VERIFIED_INFO = {
  '木曽川運動場G': {
    address:'愛知県一宮市木曽川町黒田字北宿三の切1番地1', lat:35.34715938, lng:136.77356092, accuracy:'A',
    parking:'90台（テニスコート利用者と共用）',
    toilet:'情報未確認', access:'黒田駅 徒歩約10分／木曽川駅 徒歩約12分',
    facilities:'サッカー利用可・夜間照明あり',
    spectator:'観戦場所の詳細は現地確認',
    caution:'駐車場はグラウンド利用者・テニスコート利用者共用',
    sourceUrl:'https://www.city.ichinomiya.aichi.jp/shisetsu/1008918/1044560/1009377.html', verifiedAt:'2026-10-07'
  },
  'ひかりグランド': {
    address:'〒480-0305 愛知県春日井市坂下町6丁目782-10', lat:35.2979, lng:137.0190, accuracy:'A',
    parking:'あり（専用グラウンド）', toilet:'情報未確認',
    access:'国道19号「坂下町6丁目南」交差点から約800m先を左折後、約400m',
    facilities:'フットボール専用人工芝',
    spectator:'人工芝専用グラウンド。観戦エリアは現地案内に従う',
    caution:'入口は南側、出口は北側。サッカー関係者以外も通行するため徐行・譲り合い',
    sourceUrl:'https://ascshineburg.info/cms/%E3%81%B2%E3%81%8B%E3%82%8Afc%E3%82%B0%E3%83%A9%E3%82%A6%E3%83%B3%E3%83%89%E5%87%BA%E5%85%A5%E5%8F%A3%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6/', verifiedAt:'2026-10-07'
  },
  '碧南2号地運動広場G': {
    address:'〒447-0824 愛知県碧南市港南町1丁目1番地1', lat:34.849942, lng:136.966471, accuracy:'A',
    parking:'あり（トイレのある南側駐車場を推奨）', toilet:'あり',
    access:'港南町1丁目交差点西側',
    facilities:'サッカー利用実績あり',
    spectator:'南側駐車場側のトイレ位置を確認してから観戦場所へ',
    caution:'満車時はグラウンド東側隣接道路を北進した舗装駐車場を利用。路上駐車不可',
    sourceUrl:'https://hekinanfc.net/access/', verifiedAt:'2026-10-07'
  },
  '若園運動広場G': {
    address:'〒473-0916 愛知県豊田市吉原町穴田1', lat:35.015472, lng:137.091038, accuracy:'A',
    parking:'111台', toilet:'多目的トイレあり',
    access:'名鉄三河線 若林駅から徒歩約22分',
    facilities:'スポーツ施設・予約対象',
    spectator:'身体障がい者用駐車場あり',
    caution:'月曜休場（祝日除く）',
    sourceUrl:'https://www.city.toyota.aichi.jp/shisei/shisetsu/sports/sonohoka/1006796/index.html', verifiedAt:'2026-10-07'
  },
  '池浦西公園G': {
    address:'〒446-0066 愛知県安城市池浦町狐穴15番1', lat:34.966200, lng:137.073481, accuracy:'B',
    parking:'あり', toilet:'あり（多目的トイレあり）',
    access:'安城市池浦町',
    facilities:'水道あり・複合遊具あり',
    spectator:'芝生エリアの観戦エリア利用など、主催者案内を優先',
    caution:'自動販売機なし／日影が少ないという大会案内あり。必要に応じて日除けを準備',
    sourceUrl:'https://www.city.anjo.aichi.jp/shisei/shisetsu/shisetsu1081.html', verifiedAt:'2026-10-07'
  },
  'はままつフルーツパーク時之栖G': {
    address:'〒431-2102 静岡県浜松市浜名区都田町4263-1', lat:34.841850, lng:137.730888, accuracy:'B',
    parking:'800台・無料', toilet:'あり（園内施設）',
    access:'新東名浜松SAスマートICから約5分／フルーツパーク駅 徒歩約8分',
    facilities:'サッカー場あり・事前予約制',
    spectator:'施設内の観覧場所・利用ルールに従う',
    caution:'開園時間は原則9:00～17:00。営業・施設利用時間は事前確認',
    sourceUrl:'https://hamamatsu-fp.co.jp/guide/', verifiedAt:'2026-10-07'
  },
  '中部大学スポーツパーク日進G': {
    address:'〒470-0111 愛知県日進市米野木町南山711-1', lat:35.1280, lng:137.0380, accuracy:'A',
    parking:'あり（約30台との案内あり）', toilet:'情報未確認',
    access:'日進市米野木町南山',
    facilities:'人工芝・LED照明完備',
    spectator:'観戦エリアは大会・主催者案内を優先',
    caution:'自家用車利用時は駐車台数に注意',
    sourceUrl:'https://aichi.barcaacademy.com/access.html', verifiedAt:'2026-10-07'
  },
  'まるはスポーツパークG': {
    address:'〒470-2305 愛知県知多郡武豊町下山ノ田64-46', lat:34.860573, lng:136.898262, accuracy:'A',
    parking:'無料駐車場あり（最新案内では普通車46台）', toilet:'あり（クラブハウス）',
    access:'南知多道路 半田ICから約10分／上ゲ駅から約2km',
    facilities:'人工芝サッカーフルコート・フットサル3面・屋根付き観覧席（100名収容）',
    spectator:'屋根付き観覧席あり',
    caution:'2026年内は月曜定休。予約状況・営業時間を事前確認',
    sourceUrl:'https://pfc.or.jp/main/newdetail/22', verifiedAt:'2026-10-07'
  },
  '愛知県森林公園運動広場G': {
    address:'〒488-8555 愛知県尾張旭市大字新居5182-1', lat:35.231903, lng:137.054734, accuracy:'B',
    parking:'あり', toilet:'情報未確認',
    access:'東名守山PA/スマートICから約10分',
    facilities:'愛知県森林公園内の運動施設',
    spectator:'公園内施設の利用ルールに従う',
    caution:'運動広場の利用時間・予約条件は事前確認',
    sourceUrl:'https://www.aichinow.pref.aichi.jp/spots/detail/1474/', verifiedAt:'2026-10-07'
  },
  '守山多目的グランド': {
    address:'〒463-0807 愛知県名古屋市守山区青山台718', lat:35.228050, lng:137.019066, accuracy:'B',
    parking:'情報未確認', toilet:'情報未確認',
    access:'名古屋市守山区青山台',
    facilities:'サッカー活動場所として確認',
    spectator:'観戦場所・駐車方法は主催者案内を優先',
    caution:'周辺道路・近隣施設への迷惑駐車に注意',
    sourceUrl:'https://el-miwa.wixsite.com/el-miwa/blank-6', verifiedAt:'2026-10-07'
  },
  '日進総合公園スポーツ広場G': {
    address:'〒470-0104 愛知県日進市岩藤町大清水919-1', lat:35.147438, lng:137.070553, accuracy:'A',
    parking:'あり', toilet:'あり',
    access:'くるりんばす「総合運動公園西」徒歩約8分',
    facilities:'スポーツ広場・野球場・テニスコート・プール等',
    spectator:'観覧席ありとの施設情報あり',
    caution:'月曜休園（祝日の場合開園）・年末年始休園',
    sourceUrl:'https://www.city.nisshin.lg.jp/kurashi/kyouiku/bunka/sports_shinko/kanren/7214.html', verifiedAt:'2026-10-07'
  }
  , '豊明市大原公園G': {
    address:'愛知県豊明市栄町大原1番地1', lat:35.045812, lng:136.985078, accuracy:'B',
    parking:'一般11台＋身障者用1台（市公式情報）', toilet:'あり',
    access:'名鉄名古屋本線 前後駅から徒歩約18分',
    facilities:'広い芝生広場・公園内の広場。地域の運動会等で利用',
    spectator:'芝生広場での観戦を想定。主催者案内を優先',
    caution:'駐車台数が少ないため、試合時は乗り合わせ等を推奨',
    sourceUrl:'https://www.city.toyoake.lg.jp/4058.htm', verifiedAt:'2026-10-07'
  }
  , 'WACTIVA ANJOグランド(人工芝)': {
    address:'〒446-0061 愛知県安城市新田町稲恵2', lat:34.971714, lng:137.092995, accuracy:'A',
    parking:'70台', toilet:'あり（施設内）',
    access:'名鉄北安城駅から徒歩10分',
    facilities:'屋外人工芝フットサル2面・ソサイチ1面、室内観覧席、屋根付きウッドデッキ、更衣室・シャワー室',
    spectator:'室内観覧席・屋根付きウッドデッキあり',
    caution:'試合形式・コート区分は大会主催者の案内を優先',
    sourceUrl:'https://oasisfc.jp/anjo/', verifiedAt:'2026-10-07'
  }
  , '豊田市五ケ丘運動公園G': {
    address:'〒471-0814 愛知県豊田市五ケ丘6丁目1番地', lat:35.061563, lng:137.19775, accuracy:'A',
    parking:'80台', toilet:'多目的トイレ・乳幼児設備あり',
    access:'おいでんバス「五ケ丘6丁目西」下車徒歩1分',
    facilities:'球技場・多目的広場・マレットゴルフ場。球技場・多目的広場は照明あり',
    spectator:'観戦時は施設の利用ルールと主催者案内を優先',
    caution:'豊田市議会資料では運動広場を2027年4月1日付で廃止予定。大会会場として使用する場合は開催時点の施設状況を確認',
    sourceUrl:'https://www.city.toyota.aichi.jp/shisei/shisetsu/sports/sonohoka/1027986/index.html', verifiedAt:'2026-10-07'
  }
  , '尾張旭市旭ケ丘G': {
    address:'〒488-0085 愛知県尾張旭市旭ケ丘町濁池地内', lat:35.229435, lng:137.039926, accuracy:'B',
    parking:'90台（無料）', toilet:'あり',
    access:'名鉄瀬戸線 尾張旭駅から車で約10分',
    facilities:'運動広場約10,000㎡・サッカー1面・ソフトボール2面・少年野球2面・更衣室',
    spectator:'観戦席の詳細は主催者案内を優先',
    caution:'夜間照明なし。利用時間は3〜9月7:00〜18:00、10〜2月7:00〜17:00',
    sourceUrl:'https://www.hamada-sports.com/owariasahi/shisetsu_asahigaoka', verifiedAt:'2026-10-07'
  }
  , '半田ぴよログスポーツパークG': {
    address:'〒475-0945 愛知県半田市池田町3-1-1', lat:34.899479, lng:136.884034, accuracy:'B',
    parking:'無料167台（多目的グラウンド案内）', toilet:'あり（多目的グラウンド）',
    access:'知多半島道路 半田中央ICから車で約5分',
    facilities:'多目的グラウンド127m×144m、サッカー2面、陸上競技場等',
    spectator:'陸上競技場・公園内施設の観覧ルールを主催者案内に合わせる',
    caution:'大会・イベント時は駐車場混雑が想定されるため、主催者の駐車案内を確認',
    sourceUrl:'https://www.city.handa.lg.jp/bunka/sports/1002825/1002831/1002836.html', verifiedAt:'2026-10-07'
  }
  , '一宮市立小信中島小学校': {
    address:'愛知県一宮市小信中島字南平口59', lat:35.315699, lng:136.747245, accuracy:'A',
    parking:'学校施設のため、試合主催者の案内を確認', toilet:'学校施設のため現地確認',
    access:'名鉄尾西線 奥町駅・玉ノ井駅周辺',
    facilities:'小学校グラウンド',
    spectator:'学校施設利用時の入場・観戦ルールを主催者案内に従う',
    caution:'学校施設のため、校内への立入・駐車は主催者の指示を優先',
    sourceUrl:'https://www.city.ichinomiya.aichi.jp/shisetsu/hoikugakko/1008931/1009257.html', verifiedAt:'2026-10-07'
  }

};

function normalizeGroundName(value){
  return String(value||'').normalize('NFKC').replace(/[\s\u3000]+/g,'').toLowerCase();
}
// 試合CSVの「○○にて（市町村） 人工芝」等の付加説明だけを除去する。
// 会場名そのものの部分一致・地名推測は行わず、正規化後の完全一致だけで紐付ける。
function normalizeGroundLookupName(value){
  return normalizeGroundName(String(value||'')
    .replace(/にて[（(][^）)]*[）)]/g,'')
    .replace(/[（(](?:人工芝|天然芝)[）)]/g,'')
    .replace(/(?:人工芝|天然芝)$/g,''));
}
let groundAliasToName = {};
function rebuildGroundAliasIndex(){
  groundAliasToName = {};
  const aliasTargets = {};
  Object.values(grounds).forEach(g=>{
    [g.name,...(Array.isArray(g.aliases)?g.aliases:[])].forEach(alias=>{
      const key=normalizeGroundLookupName(alias);
      if(!key) return;
      (aliasTargets[key]||(aliasTargets[key]=new Set())).add(g.name);
    });
  });
  Object.entries(aliasTargets).forEach(([key,names])=>{
    if(names.size===1) groundAliasToName[key]=[...names][0];
    else console.warn('別名重複のため照合対象外:',key,[...names]);
  });
}
function resolveGroundName(value){
  const key=normalizeGroundLookupName(value);
  if(!key) return null;
  const targets=groundAliasToName[key];
  return targets||null;
}
function hasValidGroundCoordinates(g){
  if(!g || g.displayEnabled===false) return false;
  if(g.lat===null || g.lat===undefined || g.lat==='' ||
     g.lng===null || g.lng===undefined || g.lng==='') return false;
  const lat=Number(g.lat),lng=Number(g.lng);
  return Number.isFinite(lat)&&Number.isFinite(lng)&&
    lat>=-90&&lat<=90&&lng>=-180&&lng<=180;
}
function parseGroundDisplayEnabled(value){
  if(value===false) return false;
  const v=String(value==null?'':value).trim().toUpperCase();
  return !(v==='FALSE'||v==='0'||v==='NO');
}

let grounds = {};        // name -> {name, address, lat, lng, accuracy, mapUrl, sourceUrl, updatedAt, matches:[]}
let groundMarkers = {};  // name -> leaflet marker
let unregisteredGroundCandidates = {}; // 試合データにはあるが、会場マスタにない会場名
let provisionalGroundMarkers = {};    // 位置候補を地図上で確認するための仮ピン
let groundsVisible = true;
const GROUND_COLOR = '#1B4B66'; // 淡色地図の背景でも視認しやすい濃紺

function groundIcon(){
  return L.divIcon({
    className: '',
    html: `<div style="width:28px;height:28px;border-radius:7px;background:${GROUND_COLOR};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;font-size:14px;">⚽</div>`,
    iconSize: [28,28],
    iconAnchor: [14,14],
  });
}

// 地図表示用の確定会場マスターAPI。候補カタログAPI（?type=grounds）とは分離する。
const GROUND_MASTER_API_URL = 'https://script.google.com/macros/s/AKfycbwo1C-XsWwk8l1JRMe0yyWR9jQzVyCoURTiEjzKKCuLM9O775H9vWouCRKoZQNINnfWhA/exec';

function fetchGroundMasterJsonp(){
  return new Promise((resolve,reject)=>{
    const callbackName='__siriusGroundMasterCallback';
    const script=document.createElement('script');
    let settled=false;
    const cleanup=()=>{
      if(settled) return;
      settled=true;
      try{ delete window[callbackName]; }catch(e){ window[callbackName]=undefined; }
      if(script.parentNode) script.parentNode.removeChild(script);
    };
    window[callbackName]=(payload)=>{
      cleanup();
      if(payload && payload.ok && Array.isArray(payload.grounds)) resolve(payload.grounds);
      else reject(new Error(payload && payload.error || 'ground-master API response invalid'));
    };
    script.onerror=()=>{
      cleanup();
      reject(new Error('ground-master API JSONP load failed'));
    };
    script.src=GROUND_MASTER_API_URL+'?type=ground-master&callback='+callbackName+'&_='+Date.now();
    document.head.appendChild(script);
  });
}

const GROUND_MASTER_CACHE_KEY = 'sirius_ground_master_cache_v1';

function readGroundMasterCache(){
  try{
    const raw=localStorage.getItem(GROUND_MASTER_CACHE_KEY);
    if(!raw) return null;
    const cached=JSON.parse(raw);
    if(cached && cached.version===1 && Array.isArray(cached.rows) && cached.rows.length) return cached;
  }catch(error){
    console.warn('グラウンドマスタキャッシュを読み込めませんでした:',error);
  }
  return null;
}

function writeGroundMasterCache(rows){
  try{
    localStorage.setItem(GROUND_MASTER_CACHE_KEY,JSON.stringify({
      version:1,
      savedAt:new Date().toISOString(),
      rows
    }));
    return true;
  }catch(error){
    console.warn('グラウンドマスタキャッシュを保存できませんでした:',error);
    return false;
  }
}

function applyGroundMasterRows(sourceRows,source){
  grounds={};
  const skippedGroundRows=[],duplicateGroundNames=[];
  sourceRows.forEach((item,index)=>{
    const name=String(item.ground||item.name||item.officialName||'').trim();
    if(!name) return;
    if(grounds[name]) duplicateGroundNames.push({name,row:index+2});
    const verified=GROUND_VERIFIED_INFO[name]||{};
    const rawLat=item.lat,rawLng=item.lng;
    const parsedLat=rawLat===null||rawLat===undefined||String(rawLat).trim()===''?null:Number(rawLat);
    const parsedLng=rawLng===null||rawLng===undefined||String(rawLng).trim()===''?null:Number(rawLng);
    const lat=Number.isFinite(parsedLat)?parsedLat:null;
    const lng=Number.isFinite(parsedLng)?parsedLng:null;
    const finalLat=Number.isFinite(verified.lat)?verified.lat:lat;
    const finalLng=Number.isFinite(verified.lng)?verified.lng:lng;
    if(finalLat===null||finalLng===null){
      skippedGroundRows.push({name,lat:rawLat,lng:rawLng,displayEnabled:item.displayEnabled});
    }
    const rawAliases=Array.isArray(item.aliases)?item.aliases:
      (typeof item.aliases==='string'?item.aliases.split(/[;,、]/):[]);
    grounds[name]={
      name,
      groundId:String(item.groundId||item.ground_id||'').trim(),
      officialName:String(item.officialName||item.official_name||name).trim(),
      aliases:rawAliases.map(v=>String(v||'').trim()).filter(Boolean),
      venueType:String(item.venueType||item.venue_type||'').trim(),
      masterStatus:String(item.masterStatus||item.master_status||'').trim(),
      displayEnabled:item.displayEnabled===undefined&&item.display_enabled===undefined
        ? true : parseGroundDisplayEnabled(item.displayEnabled!==undefined?item.displayEnabled:item.display_enabled),
      coordinateStatus:String(item.coordinateStatus||item.coordinate_status||'').trim(),
      plusCode:String(item.plusCode||item.plus_code||'').trim(),
      address:verified.address||String(item.address||'').trim(),
      lat:finalLat,lng:finalLng,
      accuracy:verified.accuracy||String(item.accuracy||'').trim(),
      mapUrl:String(item.mapUrl||item.map_url||'').trim(),
      sourceUrl:verified.sourceUrl||String(item.sourceUrl||item.source_url||'').trim(),
      updatedAt:verified.verifiedAt||String(item.updatedAt||item.updated_at||'').trim(),
      parking:verified.parking||String(item.parking||'').trim(),
      toilet:verified.toilet||String(item.toilet||'').trim(),
      access:verified.access||String(item.access||'').trim(),
      facilities:verified.facilities||String(item.facilities||'').trim(),
      spectator:verified.spectator||String(item.spectator||'').trim(),
      caution:verified.caution||String(item.caution||'').trim(),
      matches:[]
    };
  });
  rebuildGroundAliasIndex();
  console.info('GROUND_LOOKUP_DIAG_v2',{
    masterCount:Object.keys(grounds).length,
    lookupIndexCount:Object.keys(groundAliasToName||{}).length,
    masterNameLookupCount:Object.values(grounds).filter(g=>groundAliasToName[normalizeGroundLookupName(g.name)]===g.name).length,
    lookupSamples:Object.values(grounds).slice(0,5).map(g=>({name:g.name,key:normalizeGroundLookupName(g.name),resolved:resolveGroundName(g.name)}))
  });
  console.log('grounds loaded:',Object.keys(grounds).length,'source:',source,
    'map-enabled:',Object.values(grounds).filter(hasValidGroundCoordinates).length);
  if(skippedGroundRows.length) console.info('地図ピン対象外（座標未設定/不正または表示無効）:',skippedGroundRows);
  if(duplicateGroundNames.length) console.warn('グラウンドマスタの重複名:',duplicateGroundNames);
  return Object.keys(grounds).length>0;
}

async function refreshGroundMasterInBackground(){
  const started=performance.now();
  try{
    const rows=await fetchGroundMasterJsonp();
    const fetchedAt=performance.now();
    if(!Array.isArray(rows)||!rows.length) throw new Error('ground-master API returned no rows');
    writeGroundMasterCache(rows);
    const applied=applyGroundMasterRows(rows,'ground-master API (background refresh)');
    const appliedAt=performance.now();
    if(applied){
      // キャッシュ版で先に取り込んだ試合履歴を、最新マスタへ再紐付けする。
      if(typeof rebuildGroundMatchLinksAndFindUnknowns==='function') rebuildGroundMatchLinksAndFindUnknowns();
      if(typeof refreshGroundMarkers==='function') refreshGroundMarkers();
      if(typeof plotUnregisteredGroundCandidates==='function' && Object.keys(unregisteredGroundCandidates||{}).length){
        void plotUnregisteredGroundCandidates(15);
      }
    }
    console.info('[SIRIUS GROUND CACHE] background refresh complete',{
      count:rows.length,
      fetchMs:Math.round((fetchedAt-started)*10)/10,
      applyMs:Math.round((appliedAt-fetchedAt)*10)/10,
      totalMs:Math.round((appliedAt-started)*10)/10
    });
    return applied;
  }catch(error){
    console.warn('[SIRIUS GROUND CACHE] background refresh failed; cached master remains active:',error);
    return false;
  }
}

async function loadGroundsFromSheet(){
  // 基準マスターはアプリ同梱データを即時適用し、最新情報だけをAPIから非同期で補完する。
  // APIが失敗しても、組み込み済みの会場名・ID・表示可否・座標で画面を継続できる。
  const embeddedRows=(typeof SIRIUS_GROUND_MASTER_DATA!=='undefined' && Array.isArray(SIRIUS_GROUND_MASTER_DATA))
    ? SIRIUS_GROUND_MASTER_DATA : [];
  if(embeddedRows.length){
    const embeddedApplied=applyGroundMasterRows(embeddedRows,'embedded app-master-data.js');
    if(embeddedApplied){
      console.info('[SIRIUS GROUND MASTER] embedded master applied',{
        count:embeddedRows.length,
        displayEnabled:embeddedRows.filter(row=>parseGroundDisplayEnabled(row.display_enabled)).length
      });
      // 最新マスター（別名等を含む）は裏で更新し、試合履歴・マーカーを再構築する。
      void refreshGroundMasterInBackground();
      return true;
    }
  }
  // 前回のマスタを先に適用し、初期表示を待たせずに最新データを裏で取得する。
  const cached=readGroundMasterCache();
  if(cached){
    const cacheAgeMs=Date.now()-Date.parse(cached.savedAt||'');
    const applied=applyGroundMasterRows(cached.rows,'localStorage cache');
    if(applied){
      console.info('[SIRIUS GROUND CACHE] cache hit',{
        count:cached.rows.length,
        ageHours:Number.isFinite(cacheAgeMs)?Math.round(cacheAgeMs/360000)/10:null
      });
      void refreshGroundMasterInBackground();
      return true;
    }
  }

  let sourceRows=[];
  let source='ground-master API';
  let fromApi=false;
  try{
    const master=await fetchGroundMasterJsonp();
    if(master.length){
      sourceRows=master;
      fromApi=true;
    }else throw new Error('ground-master API returned no rows');
  }catch(apiError){
    console.warn('確定会場マスターAPIを取得できないため、従来CSVへフォールバックします。',apiError);
    try{
      if(!GROUNDS_CSV_URL) throw apiError;
      const res=await fetch(GROUNDS_CSV_URL,{cache:'no-store'});
      if(!res.ok) throw new Error('HTTP '+res.status);
      const rows=parseCSV(await res.text());
      const headerIdx=rows.findIndex(r=>r.map(c=>String(c).trim()).includes('ground'));
      if(headerIdx===-1) throw new Error('groundsヘッダが見つかりません');
      const header=rows[headerIdx].map(c=>String(c).trim());
      const idx=name=>header.indexOf(name);
      const iGround=idx('ground'),iAddress=idx('address'),iLat=idx('lat'),iLng=idx('lng');
      const iAccuracy=idx('accuracy'),iMap=idx('map_url'),iSource=idx('source_url'),iUpdated=idx('updated_at');
      if(iGround<0||iLat<0||iLng<0) throw new Error('ground / lat / lng が不足しています');
      sourceRows=rows.slice(headerIdx+1).map(r=>({
        ground:r[iGround],address:iAddress>=0?r[iAddress]:'',lat:iLat>=0?r[iLat]:'',
        lng:iLng>=0?r[iLng]:'',accuracy:iAccuracy>=0?r[iAccuracy]:'',
        mapUrl:iMap>=0?r[iMap]:'',sourceUrl:iSource>=0?r[iSource]:'',
        updatedAt:iUpdated>=0?r[iUpdated]:'',aliases:[],displayEnabled:true
      }));
      source='legacy CSV fallback';
    }catch(csvError){
      console.error('grounds source fetch failed',csvError);
      toast('グラウンド情報の取得に失敗しました');
      return false;
    }
  }

  const applied=applyGroundMasterRows(sourceRows,source);
  if(applied && fromApi) writeGroundMasterCache(sourceRows);
  return applied;
}

// Apps Scriptウェブアプリのデプロイ後URL(書き込み用)。設定するまではローカル保存のみで動作します。
const GROUND_MEMO_WRITE_URL = 'https://script.google.com/macros/s/AKfycbwo1C-XsWwk8l1JRMe0yyWR9jQzVyCoURTiEjzKKCuLM9O775H9vWouCRKoZQNINnfWhA/exec';
// grounds_memo タブを「ウェブに公開」したCSV URL(読み込み用)。設定するまでは自分のブラウザのメモのみ表示されます。
const GROUND_MEMO_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTEA-Qh6qyA6ODIbsqqYmWh7AfABhhpJbpXLi571XVoj86uHFJaWgDYt3vbVKOm9gO3Y9i5Vxjqesub/pub?gid=1404825293&single=true&output=csv';

let groundMemoCache={};const GROUND_MEMO_LOCAL_KEY='ground_memo_posts_v2';function loadGroundMemoPosts(){try{const x=JSON.parse(localStorage.getItem(GROUND_MEMO_LOCAL_KEY)||'{}');Object.keys(x).forEach(k=>groundMemoCache[k]=Array.isArray(x[k])?x[k]:[x[k]]);Object.keys(localStorage).filter(k=>k.indexOf('ground_memo_')===0).forEach(k=>{const n=k.slice(12),v=localStorage.getItem(k)||'';if(v&&!groundMemoCache[n])groundMemoCache[n]=[{date:'',poster:'',memo:v}]})}catch(e){}}function saveGroundMemoPosts(){try{localStorage.setItem(GROUND_MEMO_LOCAL_KEY,JSON.stringify(groundMemoCache))}catch(e){}}async function loadGroundMemosFromSheet(){if(!GROUND_MEMO_CSV_URL){groundMemoCache={};return}try{const r=await fetch(GROUND_MEMO_CSV_URL,{cache:'no-store'});if(!r.ok)throw Error(r.status);const rows=parseCSV(await r.text()),hi=rows.findIndex(r=>r.map(c=>String(c).trim()).includes('ground'));if(hi<0)throw Error('grounds_memo CSVにground列がありません');const h=rows[hi].map(c=>String(c).trim()),ig=h.indexOf('ground'),im=h.indexOf('memo'),id=h.indexOf('date')>=0?h.indexOf('date'):h.indexOf('updated_at'),ip=h.indexOf('poster')>=0?h.indexOf('poster'):h.indexOf('author');if(ig<0||im<0)throw Error('grounds_memo CSVに必須列がありません');const sheetCache={};for(let i=hi+1;i<rows.length;i++){const row=rows[i],n=String(row[ig]||'').trim(),m=String(row[im]||'').trim();if(!n||!m)continue;const p={date:id>=0?String(row[id]||''):'',poster:ip>=0?String(row[ip]||''):'',memo:m},z=sheetCache[n]||(sheetCache[n]=[]);if(!z.some(x=>x.memo===p.memo&&x.date===p.date&&x.poster===p.poster))z.push(p)}groundMemoCache=sheetCache;try{localStorage.removeItem(GROUND_MEMO_LOCAL_KEY);Object.keys(localStorage).filter(k=>k.indexOf('ground_memo_')===0).forEach(k=>localStorage.removeItem(k))}catch(storageError){}saveGroundMemoPosts()}catch(e){groundMemoCache={};console.error('ground memo sheet fetch failed; local memo data ignored',e)}}function getGroundMemoPosts(n){return groundMemoCache[n]||[]}async function addGroundMemoPost(n,m,poster){m=String(m||'').trim();if(!m)return false;const p={date:new Date().toISOString(),poster:String(poster||'').trim(),memo:m};(groundMemoCache[n]||(groundMemoCache[n]=[])).unshift(p);saveGroundMemoPosts();if(!GROUND_MEMO_WRITE_URL)return true;try{await fetch(GROUND_MEMO_WRITE_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'append',ground:n,memo:m,poster:p.poster,date:p.date})});return true}catch(e){return false}}
function groundAccuracyLabel(a){
  const x=(a||'').toString().trim().toUpperCase();
  return ({A:'正確な場所',B:'公式活動場所・主会場',C:'市町村・地域の代表地点',D:'位置未確認'})[x] || '未設定';
}
function groundAccuracyBadge(a){
  const x=(a||'').toString().trim().toUpperCase();
  const cls=['A','B','C','D'].includes(x) ? x : 'D';
  return `<span class="accuracy-badge accuracy-${cls}">${escapeHtml(x || '?')}</span>`;
}
function groundMarkerOpacity(g){
  const a=(g.accuracy||'').trim().toUpperCase();
  return a==='A' ? 1 : a==='B' ? 0.9 : a==='C' ? 0.68 : a==='D' ? 0.45 : 0.8;
}

function groundPopupHtml(g){
  const matches = matchesForGrade(g.matches).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const wins=matches.filter(m=>m.result==='勝').length, draws=matches.filter(m=>m.result==='分').length, loses=matches.filter(m=>m.result==='敗').length;
  const rows=matches.map(m=>{
    const opponent=m.opponent||'';
    const op=opponent ? `<a href="#" data-team-link="${escapeHtml(opponent)}" style="color:#2563EB;text-decoration:none;font-weight:600;">${escapeHtml(opponent)}</a>` : '-';
    return `<div class="precord-row"><span>${escapeHtml(m.date||'')}${m.category?' '+escapeHtml(m.category):''}</span><span class="pmono">vs ${op}</span><span>${escapeHtml(m.score||'')} ${escapeHtml(m.result||'')}</span></div>`;
  }).join('');
  let otherGradeGroundBlock='';
  if(showOtherGrades){
    const rs=GRADE_OPTIONS.filter(gr=>gr!==currentGrade).map(gr=>{
      const ms=(g.matches||[]).filter(m=>(m.category||'').trim()===gr);
      return ms.length ? `<div class="precord-row"><span>${escapeHtml(gr)}（${escapeHtml(GRADE_LABELS[gr])}）</span><span>全${ms.length}試合</span><span></span></div>`:'';
    }).filter(Boolean).join('');
    if(rs) otherGradeGroundBlock=`<div class="precord"><div class="precord-title">他学年の会場実績</div>${rs}</div>`;
  }
  const memoPosts=getGroundMemoPosts(g.name).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const memoRows=memoPosts.map(x=>'<div class="ground-memo-post"><div class="ground-memo-meta">'+escapeHtml(x.date?new Date(x.date).toLocaleDateString('ja-JP'):'')+(x.poster?' ・ '+escapeHtml(x.poster):'')+'</div><div>'+escapeHtml(x.memo)+'</div></div>').join('');
  const groundMapLink=g.mapUrl
    ? `<div class="popup-actions"><a href="${escapeHtml(g.mapUrl)}" target="_blank" rel="noopener" class="popup-action primary">📍 Google Mapsで開く</a></div>`
    : `<div class="popup-actions"><a href="https://www.google.com/maps/search/?api=1&query=${g.lat},${g.lng}" target="_blank" rel="noopener" class="popup-action primary">📍 Google Mapsで開く</a></div>`;
  const address=g.address?escapeHtml(g.address):'住所情報なし', accuracy=(g.accuracy||'').trim().toUpperCase();
  const sourceLink=g.sourceUrl?`<a href="${escapeHtml(g.sourceUrl)}" target="_blank" rel="noopener">情報元を確認</a>`:'';
  const infoRows=[['駐車場',g.parking],['トイレ',g.toilet],['アクセス',g.access],['施設',g.facilities],['観戦',g.spectator],['注意',g.caution]].filter(x=>x[1]).map(x=>`<div class="ground-info-row"><span class="ground-info-label">${x[0]}</span><span>${escapeHtml(x[1])}</span></div>`).join('');
  const verifiedCount=[g.address,g.parking,g.toilet,g.access,g.facilities,g.spectator,g.caution].filter(Boolean).length;
  const summary=matches.length?`<div class="match-summary"><div class="match-stat"><b>${wins}</b><span>勝</span></div><div class="match-stat"><b>${draws}</b><span>分</span></div><div class="match-stat"><b>${loses}</b><span>敗</span></div><div class="match-stat"><b>${matches.length}</b><span>試合</span></div></div>`:'';
  const quick=`<div class="ground-quick">${g.parking?`<span class="ground-chip">🚗 <b>${escapeHtml(g.parking)}</b></span>`:''}${g.toilet?`<span class="ground-chip">🚻 <b>${escapeHtml(g.toilet)}</b></span>`:''}${g.access?`<span class="ground-chip">🚉 <b>${escapeHtml(g.access)}</b></span>`:''}</div>`;
  const hint=matches.length?'<div style="font-size:10.5px;color:#64748B;margin:4px 0 6px;">対戦相手・会場名をタップすると相互に移動できます。</div>':'';
  return `<b>⚽ ${escapeHtml(g.name)}</b>
    <div class="ground-info">
      <div class="ground-info-row"><span class="ground-info-label">位置精度</span><span>${groundAccuracyBadge(accuracy)}<span class="accuracy-desc">${escapeHtml(groundAccuracyLabel(accuracy))}</span></span></div>
      <div class="ground-info-row"><span class="ground-info-label">住所</span><span>${address}</span></div>
      ${quick}
      ${infoRows}
      <div class="ground-info-row"><span class="ground-info-label">情報充実度</span><span>${verifiedCount}/7項目</span></div>
      ${g.updatedAt?`<div class="ground-info-row"><span class="ground-info-label">最終確認</span><span>${escapeHtml(g.updatedAt)}</span></div>`:''}
      ${sourceLink?`<div class="ground-source">${sourceLink}</div>`:''}
    </div>
    <div class="precord">
      <div class="precord-title">この会場の観戦履歴（${escapeHtml(GRADE_LABELS[currentGrade]||currentGrade)}）</div>
      ${summary}${hint}
      ${rows||'<div style="font-size:11px;color:#5A6472;">この学年の試合記録はありません</div>'}
    </div>
    ${otherGradeGroundBlock}
    <div class="ground-memo-section"><div class="precord-title">みんなの観戦メモ ${memoPosts.length?'('+memoPosts.length+'件)':''}</div>${memoRows||'<div style="font-size:11px;color:#5A6472;">まだ投稿はありません</div>'}<textarea class="ground-memo-input" placeholder="駐車場・アクセス・観戦場所などを投稿" style="width:100%;min-height:50px;font-size:11px;padding:5px;border:1px solid #DDD8CB;border-radius:4px;box-sizing:border-box;margin-top:5px;"></textarea><input class="ground-memo-poster" placeholder="投稿者（任意）" style="width:100%;font-size:11px;padding:5px;border:1px solid #DDD8CB;border-radius:4px;box-sizing:border-box;margin-top:4px;"><button class="btn btn-sm btn-primary" data-act="add-ground-memo" style="margin-top:4px;width:100%;">メモを投稿</button></div>
    ${groundMapLink}`;
}

function groundHasCurrentGradeMatches(g){
  return matchesForGrade(g.matches).length > 0;
}
function groundHasOtherGradeMatches(g){
  return matchesForOtherGrades(g.matches).length > 0;
}

function applyGroundGradeFilter(){
  const groundList = Object.values(grounds);
  // 選択年度・学年に一致する会場が1件もない場合でも、会場マスタのピンを消さない。
  // 戦績データ未取得や場所名の不一致があっても、グラウンド検索・確認を継続できるようにする。
  const hasFilteredGrounds = groundList.some(g =>
    groundHasCurrentGradeMatches(g) || (showOtherGrades && groundHasOtherGradeMatches(g))
  );
  if(groundsVisible && !hasFilteredGrounds && groundList.length){
    console.warn('選択年度・学年に一致する試合会場がありません。登録済みグラウンドを全件表示します。');
  }
  groundList.forEach(g=>{
    const marker = groundMarkers[g.name];
    if(!marker) return;
    const hasMatch = groundHasCurrentGradeMatches(g) || (showOtherGrades && groundHasOtherGradeMatches(g));
    const shouldShow = groundsVisible && (!hasFilteredGrounds || hasMatch);
    const onMap = map.hasLayer(marker);
    if(shouldShow && !onMap) marker.addTo(map);
    if(!shouldShow && onMap) map.removeLayer(marker);
  });
}

function clearGroundFocus(){
  Object.values(groundMarkers).forEach(m=>{
    const tt=m.getTooltip && m.getTooltip();
    const el=tt && tt.getElement && tt.getElement();
    if(el) el.classList.remove('ground-label-selected');
  });
  document.body.classList.remove('ground-focus');
}
function focusGroundLabel(name){
  clearGroundFocus();
  const marker=groundMarkers[name];
  if(!marker) return;
  const tt=marker.getTooltip && marker.getTooltip();
  const el=tt && tt.getElement && tt.getElement();
  if(el){
    document.body.classList.add('ground-focus');
    el.classList.add('ground-label-selected');
  }
}
function renderGroundMarker(g){
  if(!hasValidGroundCoordinates(g)) return;
  const marker = L.marker([g.lat, g.lng], { icon: groundIcon(), riseOnHover:true, autoPanOnFocus:true });
  marker.setOpacity(groundMarkerOpacity(g));
  marker.bindPopup(groundPopupHtml(g), { maxWidth: 340, minWidth: 250, className:'ground-popup', autoPan:true, autoPanPaddingTopLeft:[12,72], autoPanPaddingBottomRight:[12,24] });
  const acc=(g.accuracy||'').trim().toUpperCase();
  marker.bindTooltip(`${g.name}${acc ? ' ['+acc+']' : ''}`, { permanent:true, direction:'top', offset:[0,-12], className:'name-label ground-label' });
  marker.on('click', ()=>{ focusGroundLabel(g.name); });
  marker.on('popupopen', (e)=>{
    const container = e.popup.getElement();
    const btn = container.querySelector('[data-act="add-ground-memo"]');container.querySelectorAll('[data-team-link]').forEach(el=>el.onclick=ev=>{ev.preventDefault();openTeamByName(el.dataset.teamLink)});
    const ta=container.querySelector('.ground-memo-input'),po=container.querySelector('.ground-memo-poster');if(btn&&ta)btn.addEventListener('click',async()=>{btn.disabled=true;const ok=await addGroundMemoPost(g.name,ta.value,po?po.value:'');btn.disabled=false;if(ok){marker.setPopupContent(groundPopupHtml(g));marker.openPopup();toast('メモを投稿しました')}else toast('メモの投稿に失敗しました')})
  });
  // 表示対象の判定は一括フィルタ側に集約し、学年切替時の表示漏れを防ぐ。
  if(groundsVisible) marker.addTo(map);
  groundMarkers[g.name] = marker;
}

function upsertGroundMatch(placeName, info){
  const canonicalName=resolveGroundName(placeName);
  const g=canonicalName?grounds[canonicalName]:null;
  if(!g){
    const name=String(placeName||'').trim();
    if(name){
      const item=unregisteredGroundCandidates[name]||(unregisteredGroundCandidates[name]={name,matches:[]});
      if(info&&!item.matches.some(m=>m.date===info.date&&m.opponent===info.opponent&&m.score===info.score)) item.matches.push(info);
    }
    return false;
  }
  const key=[info.date,info.opponent,info.score,info.result].join('|');
  if(g.matches.some(m=>[m.date,m.opponent,m.score,m.result].join('|')===key)) return true;
  g.matches.push(info);
  return true;
}

/* ---------------- 未登録会場の検出と仮プロット ---------------- */
// 座標はOSM/Nominatimの検索候補。マスタには書き込まず、確認用の仮ピンとしてのみ表示する。
function rebuildGroundMatchLinksAndFindUnknowns(){
  // importRows() はCSVの各行から会場履歴を直接 grounds[].matches に登録する。
  // 既存チームデータは重複判定により place が補完されない場合があるため、
  // points[].matches の再走査を理由に、CSVから登録済みの履歴を消去してはならない。
  // 既存履歴・未登録候補を保持したまま、placeを持つチーム試合だけ追加補完する。
  let scanned=0,linked=0,unknown=0;
  (Array.isArray(points)?points:[]).forEach(p=>{
    (Array.isArray(p.matches)?p.matches:[]).forEach(m=>{
      const place=String(m.place||m.venue||m.ground||'').trim();
      if(!place) return;
      scanned++;
      const info={
        date:m.date||'',
        category:m.category||'',
        opponent:m.opponentTeamName||m.opponent||p.name||'',
        score:m.score||'',
        result:m.result||''
      };
      if(upsertGroundMatch(place,info)) linked++;
      else unknown++;
    });
  });
  const linkedGrounds=Object.values(grounds).filter(g=>g.matches.length>0);
  const registeredMatchCount=linkedGrounds.reduce((sum,g)=>sum+g.matches.length,0);
  console.info('会場履歴の再紐付け:',{
    teamMatchesWithVenue:scanned,
    linkedMatchCount:linked,
    linkedGroundCount:linkedGrounds.length,
    registeredMatchCount,
    unmatchedMatchCount:unknown,
    unregisteredGroundCandidateCount:Object.keys(unregisteredGroundCandidates||{}).length,
    unregisteredGroundNames:Object.keys(unregisteredGroundCandidates||{}).sort(),
    groundMasterNames:Object.values(grounds).map(g=>({name:g.name,aliases:g.aliases||[]})),
    aliasIndexCount:Object.keys(groundAliasToName||{}).length,
    samples:linkedGrounds.slice(0,8).map(g=>({ground:g.name,count:g.matches.length}))
  });
}

function addUpcomingGroundCandidates(matches){
  let scanned=0;
  (Array.isArray(matches)?matches:[]).forEach(match=>{
    const venue=[match.venue,match.groundName,match.ground,match.location,match.place,match.field,match.stadium,match.会場,match.グラウンド]
      .find(value=>typeof value==='string'&&value.trim());
    const name=String(venue||'').trim();
    if(!name) return;
    scanned++;
    if(resolveGroundName(name)) return;
    const item=unregisteredGroundCandidates[name]||(unregisteredGroundCandidates[name]={name,matches:[]});
    const info={date:match.date||'',category:match.category||'',opponent:match.title||match.name||'',score:'',result:''};
    if(!item.matches.some(m=>m.date===info.date&&m.category===info.category&&m.opponent===info.opponent)) item.matches.push(info);
  });
  console.info('公式試合予定からの未登録会場検出:',{scheduleRows:(Array.isArray(matches)?matches.length:0),venueRows:scanned,unknown:Object.keys(unregisteredGroundCandidates).length});
  return scanned;
}



async function discoverUnregisteredGroundsFromPublishedCsv(){
  if(typeof ALL_GRADES_CSV_URL==='undefined'||typeof parseCSV!=='function') return {ok:false,reason:'試合CSV設定がありません'};
  try{
    // 戦績取込で取得済みのCSVを再利用し、同一CSVの二重通信を防ぐ。
    const rows=await getPublishedMatchRows();
    const headerIndex=rows.findIndex(row=>
      (row.includes('日付')&&row.includes('FC名'))||
      ((row.includes('team')||row.includes('チーム名'))&&(row.includes('date')||row.includes('日付')))
    );
    if(headerIndex<0) throw new Error('会場検出用のヘッダー行が見つかりません');
    const header=rows[headerIndex].map(v=>String(v||'').trim());
    const index=names=>names.map(name=>header.indexOf(name)).find(i=>i>=0)??-1;
    const venueIndex=header.includes('日付')&&header.includes('FC名')?header.indexOf('場所'):index(['place','venue','ground','場所','会場','グラウンド']);
    const teamIndex=header.includes('日付')&&header.includes('FC名')?header.indexOf('FC名'):index(['team','チーム名']);
    const dateIndex=header.includes('日付')&&header.includes('FC名')?header.indexOf('日付'):index(['date','日付']);
    const categoryIndex=header.includes('日付')&&header.includes('FC名')?header.indexOf('カテゴリ'):index(['category','カテゴリ']);
    if(venueIndex<0) return {ok:true,venueColumn:false,rows:Math.max(0,rows.length-headerIndex-1),uniqueVenues:0,unknown:0};
    let scanned=0;
    for(let i=headerIndex+1;i<rows.length;i++){
      const row=rows[i]||[],name=String(row[venueIndex]||'').trim();
      if(!name) continue;
      scanned++;
      if(resolveGroundName(name)) continue;
      const candidate=unregisteredGroundCandidates[name]||(unregisteredGroundCandidates[name]={name,matches:[]});
      const sample={date:dateIndex>=0?String(row[dateIndex]||''):'',category:categoryIndex>=0?String(row[categoryIndex]||''):'',opponent:teamIndex>=0?String(row[teamIndex]||''):'',score:'',result:''};
      if(!candidate.matches.some(m=>m.date===sample.date&&m.category===sample.category&&m.opponent===sample.opponent)) candidate.matches.push(sample);
    }
    const uniqueVenues=new Set(rows.slice(headerIndex+1).map(row=>String((row||[])[venueIndex]||'').trim()).filter(Boolean)).size;
    const result={ok:true,venueColumn:true,venueRows:scanned,uniqueVenues,unknown:Object.keys(unregisteredGroundCandidates).length};
    console.info('公開試合CSVからの未登録会場検出:',result);
    return result;
  }catch(error){
    console.warn('公開試合CSVからの未登録会場検出に失敗:',error);
    return {ok:false,reason:String(error)};
  }
}



function provisionalGroundIcon(){
  return L.divIcon({className:'',html:'<div style="width:27px;height:27px;border-radius:50%;background:#D97706;border:2px dashed #fff;box-shadow:0 1px 4px rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font-size:14px;">?</div>',iconSize:[27,27],iconAnchor:[13,13]});
}
async function plotUnregisteredGroundCandidates(maxSearches=15){
  Object.values(provisionalGroundMarkers).forEach(marker=>map.removeLayer(marker));
  provisionalGroundMarkers={};
  if(typeof loadSiriusGroundCatalog==='function'&&!siriusGroundCatalogLoaded) await loadSiriusGroundCatalog();
  const catalog=Array.isArray(siriusGroundCatalog)?siriusGroundCatalog:[];
  const candidates=Object.values(unregisteredGroundCandidates)
    .filter(item=>!resolveGroundName(item.name))
    .sort((a,b)=>(b.matches||[]).length-(a.matches||[]).length);
  if(!candidates.length){console.info('未登録会場: 0件（正式名・別名照合結果）');return;}
  if(!catalog.length){console.warn('会場カタログが取得できないため、未登録会場の表示を保留しました。');return;}
  let plotted=0,unresolved=[],unverified=[];
  const limit=Math.max(0,Number(maxSearches)||0),selected=candidates.slice(0,limit);
  for(const item of selected){
    const target=normalizeGroundName(item.name);
    const matches=catalog.filter(g=>normalizeGroundName(g.ground)===target);
    const entry=matches.length===1?matches[0]:null;
    const status=String(entry&&entry.geoStatus||'未調査').trim();
    const lat=entry?Number(entry.lat):NaN,lng=entry?Number(entry.lng):NaN;
    if(!entry||entry.lat===null||entry.lat===''||entry.lng===null||entry.lng===''||!Number.isFinite(lat)||!Number.isFinite(lng)){
      unresolved.push(item.name);continue;
    }
    if(status!=='確認済み'){unverified.push({name:item.name,status});continue;}
    const marker=L.marker([lat,lng],{icon:provisionalGroundIcon(),riseOnHover:true});
    const address=String(entry.address||'').trim(),mapQuery=address||item.name;
    const mapSearch='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(mapQuery);
    const sourceUrls=Array.isArray(entry.sourceUrls)?entry.sourceUrls:[];
    const sourceLinks=sourceUrls.slice(0,3).map(url=>'<div style="font-size:10px;margin-top:3px"><a href="'+escapeHtml(url)+'" target="_blank" rel="noopener noreferrer">公式出典ページ ↗</a></div>').join('');
    marker.bindPopup('<b>✓ 会場カタログ（座標確認済み）</b><div style="margin-top:5px;font-weight:600;">'+escapeHtml(item.name)+'</div>'+(address?'<div style="font-size:11px;margin-top:4px;">住所：'+escapeHtml(address)+'</div>':'')+'<div style="font-size:11px;margin-top:5px;">試合データでの登場 '+item.matches.length+'件</div><div style="font-size:11px;color:#166534;margin-top:5px;">座標状態：確認済み</div><div style="font-size:11px;margin-top:4px;">出典登録 '+Number(entry.sourceCount||0)+'件</div>'+sourceLinks+'<div style="margin-top:6px"><a href="'+mapSearch+'" target="_blank" rel="noopener noreferrer">住所をGoogleマップで確認</a></div>',{maxWidth:320});
    marker.bindTooltip(item.name+'［座標確認済み］',{permanent:true,direction:'top',offset:[0,-10],className:'name-label'});
    if(groundsVisible) marker.addTo(map);
    provisionalGroundMarkers[item.name]=marker;plotted++;
  }
  console.info('会場カタログによる未登録会場の表示結果:',{detected:candidates.length,checked:selected.length,plotted,unresolved,unverified,limit});
  if(plotted&&typeof scheduleGroundCenter==='function') scheduleGroundCenter();
  if(candidates.length>limit) console.info('今回の表示対象外の未登録会場:',candidates.length-limit);
}



function refreshGroundMarkers(){
  Object.values(groundMarkers).forEach(m=> map.removeLayer(m));
  groundMarkers = {};
  Object.values(grounds).forEach(g=> renderGroundMarker(g));
  applyGroundGradeFilter();
}
const groundModeHint=document.getElementById('groundModeHint');
if(groundModeHint) groundModeHint.addEventListener('click',()=>{
  const focused=document.body.classList.toggle('ground-focus');
  if(!focused){ clearGroundFocus(); return; }
  const first=Object.values(grounds).find(g=>map.hasLayer(groundMarkers[g.name]));
  if(first) focusGroundLabel(first.name);
});


