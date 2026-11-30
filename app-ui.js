/* ---------------- seed data (initial team list) ---------------- */
// No.18 REPLO は緯度・経度が未確定のため未収録（所在地: 愛知県 / 精度D 要確認）
const SEED_DATA = [
  ['FC golazo gol一宮', 35.3039, 136.8016, '一宮市立北方小学校を主な練習会場として確認 ｜ 精度B ｜ 活動場所', 'https://www.instagram.com/soccer_g_g_i/'],
  ['Hikari FC', 35.2979, 137.0190, '春日井市坂下町6-782-10 ｜ 精度A ｜ ◎', 'https://instagram.com/hikarifc_official'],
  ['HAPPINESS', 34.8940, 136.9540, '半田市を拠点。乙川中学校グラウンド等で活動 ｜ 精度B ｜ 複数活動場所', 'https://www.happiness-soccer.net/'],
  ['FC Toyoake', 35.0538, 137.0131, '愛知県豊明市 ｜ 精度C ｜ 市代表点（活動場所未確定）', 'https://fctoyoake.jp/'],
  ['安城北部FC', 34.9587, 137.0800, '安城市 ｜ 精度B ｜ 市代表点', 'https://anjo-hokubu-fc.main.jp/'],
  ['FC SAMURAI', 34.9547, 137.1740, '岡崎市 ｜ 精度C ｜ 市代表点', 'https://fcsamurai.net/'],
  ['FCヴェルダン', 34.9547, 137.1740, '岡崎市・幸田町内の複数グラウンドを主な活動場所として確認 ｜ 精度C ｜ 複数地域', 'https://fcverdao.amebaownd.com/'],
  ['小坂井FC', 34.8141, 137.3192, '小坂井東小・小坂井西小・新池公園を練習場所として確認 ｜ 精度B ｜ 複数活動場所', 'https://www.kozakai-fc.jp/'],
  ['アレグリード', 34.9720, 137.0090, '刈谷フットボールオアシスを活動場所として確認 ｜ 精度B ｜ 活動場所', 'https://www.instagram.com/alegreedsoccerschool/'],
  ['刈谷トラヴェッソSC', 34.9893, 137.0023, '刈谷市 ｜ 精度B ｜ 市代表点', 'https://travesso.jimdofree.com/'],
  ['FC SIRIUS', 35.1320, 137.0390, '日進市周辺 ｜ 精度C ｜ 市代表点', 'https://www.instagram.com/fc.sirius_/'],
  ['SAGARA FC', 34.7400, 138.2250, '牧之原市 ｜ 精度C ｜ 市代表点', 'https://www.instagram.com/sagarafc_/'],
  ['聖隷JFC', 34.7108, 137.7261, '浜松市 ｜ 精度C ｜ 市代表点', 'https://www.instagram.com/seirei_junior_football_club/'],
  ['キューズFC', 34.7108, 137.7261, '浜松市 ｜ 精度C ｜ 市代表点', 'https://9290.jp/kyusfc-hamamatsu/'],
  ['テンマSC', 34.7108, 137.7261, '磐田市富士見小学校を練習場として確認 ｜ 精度B ｜ 活動場所', 'https://www.just.st/index.php?in=307941&pan=top'],
  ['駿東FC', 35.1385, 138.8940, '長泉町 ｜ 精度C ｜ 町代表点', 'https://fc-nagaizumi.com/'],
  ['81FC刈谷', 34.9893, 137.0023, '刈谷市 ｜ 精度B ｜ 市代表点', 'https://www.instagram.com/81fckariya_jr_official/'],
  ['シルフィードFC', 35.1260, 136.9750, '名古屋市天白区 ｜ 精度B ｜ 区代表点', 'http://www.sylphid-fc.com/'],
  ['デラサル', 35.2250, 136.9320, '屋内フットサル場 delasal kusunokiを拠点として確認 ｜ 精度B ｜ 活動場所', 'https://delasal.com/'],
  ['旭FC', 34.9960, 136.8640, '知多市 ｜ 精度C ｜ 市代表点', 'https://www.chitashi-asahi-fc.com/'],
  ['Cグロッソ知多SC', 34.9960, 136.8640, '知多地区 ｜ 精度C ｜ 地域代表点', 'https://c-grosso.com/'],
  ['MFC.VOICE', 35.0240, 136.9020, '知多半島・東海市等 ｜ 精度B ｜ 活動地域代表点', 'https://mfcvoice.com/'],
  ['FC ALONZA', 35.0834, 137.1563, '豊田市 ｜ 精度C ｜ 市代表点', 'https://www.instagram.com/fc_alonza/'],
  ['大山田SSS', 35.0620, 136.6830, '桑名市 ｜ 精度C ｜ 市代表点', 'https://www.instagram.com/ohyamadasss/'],
  ['碧南FC', 34.8840, 136.9930, '碧南市 ｜ 精度C ｜ 市代表点', 'https://hekinanfc.net/'],
  ['八事FC', 35.1260, 136.9750, '名古屋市天白区 ｜ 精度C ｜ 区代表点', 'https://www.instagram.com/yagoto_fc/'],
  ['FCホッツ', 35.1240, 136.9710, '名古屋市天白区中平2-1105 ｜ 精度A ｜ ◎', 'https://www.fchotts.com/'],
  ['FCベルテックス', 35.5520, 137.8780, '高森町上市田423-3 ｜ 精度A ｜ ◎', 'https://fcvertex2021.studio.site/'],
  ['ネクサスNAGOYA', 35.1815, 136.9066, '名古屋市 ｜ 精度D ｜ 市代表点', 'https://www.instagram.com/fc_nexusnagoya/'],
  ['つつじが丘FC', 34.9960, 136.8640, '知多地区 ｜ 精度C ｜ 地域代表点', 'https://tsutsujifc.jimdofree.com/'],
  ['CHUKYO JFC', 35.0240, 136.9020, '東海市・大府市周辺 ｜ 精度B ｜ 市代表点', 'https://www.chukyojfc.com/'],
  ['瀬戸FC', 35.2230, 137.0840, '瀬戸市を拠点。SOLAN小学校等の活動会場を確認 ｜ 精度B ｜ 活動場所あり', 'http://www.seto-fc.jp/club/'],
  ['VIDA FC', 35.1815, 136.9066, '名古屋市 ｜ 精度B ｜ 市代表点', 'https://nagoya-vidafc.com/'],
  ['岡崎西SSS', 34.9547, 137.1740, '日名橋河川緑地運動広場を主な練習場所として確認 ｜ 精度B ｜ 活動場所', 'https://www.instagram.com/okawest_1971/'],
  ['尾西FC', 35.3039, 136.8016, '一宮市 ｜ 精度C ｜ 市代表点', 'https://www.instagram.com/bisai.fc/'],
  ['サンリッチAMARO', 35.2070, 136.9770, '守山多目的グラウンドを活動場所として確認 ｜ 精度B ｜ 活動場所', 'https://sunrich-amaro.studio.site/'],
  ['大森FC', 35.2043, 136.9994, '愛知県名古屋市守山区大森4丁目401 ｜ 精度A ｜ 拠点住所', ''],
  ['神戸FC', 34.6900, 135.1900, '兵庫県神戸市中央区八幡通3丁目2-5 ｜ 精度B ｜ 拠点住所（遠征対戦）', ''],
  ['tfa norden', 34.9960, 136.8640, '知多地区（推定） ｜ 精度D ｜ 地域代表点（住所未確認）', 'https://www.instagram.com/tfacademy2003/'],
  ['ゼラス安城FC', 34.9587, 137.0800, '安城市 ｜ 精度C ｜ 市代表点', 'https://zealous-anjo.jimdofree.com/'],
  ['岐阜K-VAMOS', 35.4230, 136.7610, '梅林中学校等を学年別の主な活動場所として確認 ｜ 精度B ｜ 複数活動場所', 'https://www.instagram.com/gifu_k_vamos/'],
  ['豊田AFC', 35.0834, 137.1563, '豊田市 ｜ 精度D ｜ 市代表点', 'https://toyotaafc.com/'],
  ['REPLO', 34.8674, 138.2575, '静岡県藤枝市 ｜ 精度D ｜ 市代表点', 'https://www.instagram.com/replo.2023/'],
  ['東海スポーツ', 35.1550, 136.9850, '名古屋市千種区・名東区・緑区 ｜ 精度C ｜ 拠点区代表点', 'https://tokaisports.jp/'],
  ['Nagoya SS', 35.1450, 136.9350, '名古屋市（昭和区・瑞穂区・千種区・南区・中川区・緑区） ｜ 精度C ｜ 拠点区代表点', 'https://nagoyass.jp/'],
  ['一宮FC', 35.3038, 136.8017, '愛知県一宮市文京1-3 ｜ 精度B ｜ 事務局住所', ''],
  ['Partigiano FC', 35.3038, 136.8017, '愛知県一宮市 ｜ 精度C ｜ 市代表点', 'https://partifc.com/'],
  ['ISS FC', 35.4227, 136.7606, '岐阜県岐阜市 ｜ 精度C ｜ 市代表点', 'https://issfc.jp/'],
  ['Citta Solare', 34.8926, 136.9323, '愛知県半田市 ｜ 精度C ｜ 市代表点', 'https://citta-solare.com/'],
  ['浜松和田JFC', 34.7108, 137.7261, '静岡県浜松市 ｜ 精度C ｜ 市代表点', ''],
  ['レゾンFC', 34.7108, 137.7261, '静岡県浜松市天竜東地域 ｜ 精度C ｜ 市代表点', ''],
  ['レッドスターチ', 35.1200, 136.8800, '名古屋市港区・中川区・熱田区 ｜ 精度C ｜ 拠点区代表点', 'https://red-starch.com/'],
  ['アクアJFC', 35.1710, 136.8760, '名古屋市中村区（他 春日井・愛西等に拠点） ｜ 精度C ｜ 拠点区代表点', 'https://www.aquasc.co.jp/fc/jfc.html'],
  ['FCパラヴェンセル', 34.7108, 137.7261, '静岡県浜松市 ｜ 精度C ｜ 市代表点', 'https://www.instagram.com/fcparavencer/'],
  ['静大付属浜松FC', 34.7186, 137.7040, '静岡県浜松市中区布橋3-2-1 ｜ 精度B ｜ 附属小学校住所', ''],
  ['名東クラブ', 35.1550, 137.0100, '名古屋市名東区 ｜ 精度C ｜ 区代表点', 'http://www.meito-club.jp/'],
  ['マルヤスFC83', 34.9440, 137.1400, '岡崎市西阿知和町下山ノ田34 ｜ 精度B ｜ 練習拠点住所', ''],
  ['富士松FC', 34.9950, 137.0200, '刈谷市北部（金山運動広場） ｜ 精度C ｜ 拠点住所', 'https://www.fujimatsu-fc.com/'],
  ['緑FC', 35.0950, 136.9450, '名古屋市緑区篠の風1-1003 ｜ 精度B ｜ 事務所住所', 'https://midorifc.com/'],
  ['安城モンキーズSC', 34.9550, 137.0950, '安城市住吉町 ｜ 精度C ｜ 市代表点', 'http://monkeys-sc.com/'],
  ['翼SCレインボー垂井', 35.3800, 136.5200, '岐阜県垂井町 ｜ 精度D ｜ 町代表点', ''],
  ['岐阜西SC', 35.4100, 136.7300, '岐阜県岐阜市（西部） ｜ 精度D ｜ 市代表点', ''],
  ['ロプタ富士', 35.1600, 138.6700, '静岡県富士市 ｜ 精度D ｜ 市代表点', ''],
  ['名古屋FCイースト', 35.1700, 137.0000, '長久手市を中心に活動。口論義・モリコロ等の活動実績を確認 ｜ 精度C ｜ 活動地域', ''],
  ['三国JSC', 36.2200, 136.1500, '三国運動公園人工芝グラウンドを本拠地として確認 ｜ 精度B ｜ 活動場所', ''],
  ['高山山王SSS', 36.1400, 137.2520, '山王小グラウンド・体育館を練習場として確認 ｜ 精度B ｜ 活動場所', ''],
  ['浜北キッカーズFC', 34.7900, 137.8100, '静岡県浜松市浜北区 ｜ 精度D ｜ 区代表点', ''],
  ['FCフェルボール愛知', 35.2470, 136.9720, '朝宮公園競技場・春日井インターフットサルクラブを練習場所として確認 ｜ 精度B ｜ 複数活動場所', 'https://fc-fervor.net/'],
  ['FC SOLEO', 35.1720, 136.8290, 'フットサルガーデンソレオを練習場所として確認 ｜ 精度B ｜ 活動場所', 'https://www.instagram.com/fcsoleo/'],
  ['SLA', 34.8890, 136.5840, '三重県鈴鹿市（推定） ｜ 精度D ｜ 市代表点（要確認）', ''],
  ['YS GEM', 35.2260, 139.1060, '神奈川県足柄下郡箱根町/足柄上郡開成町 ｜ 精度C ｜ 拠点代表点', 'https://www.ysgem-football-club.com/'],
  ['FCリベルタ', 35.1710, 136.9400, '名古屋市千種区 ｜ 精度C ｜ 区代表点', ''],
  ['FCセントレア', 34.8860, 136.8420, '愛知県常滑市 ｜ 精度C ｜ 市代表点', 'https://www.centrairtokoname.com/'],
  ['FC K-GP', 35.3980, 136.7960, '岐阜県岐南町・笠松町 ｜ 精度C ｜ 拠点町代表点', 'https://fc-kgp.club/'],
  ['FCディバイン', 35.3350, 136.8710, '愛知県江南市 ｜ 精度C ｜ 市代表点', 'http://www.fc-divine.jp/'],
  ['明和FC', 34.9420, 137.0680, '愛知県安城市南部（明和小学校） ｜ 精度B ｜ 拠点住所', 'https://sites.google.com/site/meiwafc1994/home'],
  ['ワイヴァン知立', 34.9990, 137.0270, '愛知県知立市 ｜ 精度D ｜ 市代表点', ''],
  ['TSV1973四日市', 34.9660, 136.6060, '三重県四日市市 ｜ 精度D ｜ 市代表点', ''],
  ['プログレッソTCF稲城', 35.6390, 139.5040, '東京都稲城市 ｜ 精度D ｜ 市代表点', ''],
  ['西枇FC', 35.2350, 136.8380, '愛知県清須市西枇杷島 ｜ 精度D ｜ 地域代表点', ''],
  ['アクアJFC LESTE', 35.1710, 136.8760, '名古屋市中村区（アクアJFC系列） ｜ 精度D ｜ 拠点区代表点', ''],
  ['守山FC', 35.2180, 136.9884, '名古屋市守山区大字牛牧 ｜ 精度B ｜ 活動拠点住所', ''],
  ['ひまわり幼稚園', 35.2080, 136.9780, '名古屋市守山区白山1-807 ｜ 精度C ｜ 拠点住所', ''],  ['FC KIKS', 34.8818, 136.5842, '三重県鈴鹿市で活動するサッカー少年団 ｜ 精度C ｜ 市代表点', ''],
  ['FC VICUS', 36.2300, 137.9700, '長野県松本市・安曇野市 ｜ 精度C ｜ 活動地域代表点', 'https://www.fc-vicus.com/'],
  ['FCディバイン垂井', 35.3730, 136.5350, '岐阜県不破郡垂井町宮代1577-1 ｜ 精度B ｜ 住所付近', ''],
  ['FCフォルトゥーナ', 35.0122, 136.9632, '愛知県大府市で活動 ｜ 精度C ｜ 市代表点', ''],
  ['FCラセルバ', 35.3626, 136.7497, '岐阜県羽島郡笠松町田代933 ｜ 精度B ｜ 住所付近', 'https://fc-laselva.com/'],
  ['FCリーヴェス', 34.8620, 137.0550, '愛知県西尾市 ｜ 精度C ｜ 市代表点', ''],
  ['FC円', 35.3900, 136.7500, '岐阜市・羽島市 ｜ 精度D ｜ 活動地域代表点', ''],
  ['KSC', 35.0900, 136.9500, '愛知県名古屋市緑区 ｜ 精度C ｜ 活動地域代表点', 'https://kscsince2019.wixsite.com/website'],
  ['LST', 35.2700, 136.2500, '滋賀県彦根市周辺 ｜ 精度C ｜ 市代表点', ''],
  ['RED BUZZ', 35.1200, 136.8800, '名古屋市熱田区・南区・港区・中川区・瑞穂区を拠点 ｜ 精度C ｜ 複数活動地域', ''],
  ['イーストールFC', 35.1815, 136.9066, '名古屋市 ｜ 精度D ｜ 市代表点（活動拠点未確認）', ''],
  ['グランパス名古屋', 35.1300, 136.7800, '愛知県海部郡蟹江町・名古屋市周辺 ｜ 精度B ｜ 主な活動拠点付近', 'https://nagoya-grampus.jp/'],
  ['グローブスFC', 35.1830, 137.0480, '愛知県長久手市喜婦嶽917 ｜ 精度B ｜ 住所付近', ''],
  ['コラッジョーゾ各務原', 35.4050, 136.8650, '岐阜県各務原市蘇原申子町1-21-5 ｜ 精度B ｜ 住所付近', 'https://coraggioso2014.com/'],
  ['シータス愛知', 35.1700, 137.0200, '名古屋市名東区・日進市・長久手市 ｜ 精度C ｜ 活動地域代表点', 'https://www.c-plus-aichi.com/'],
  ['トヨタSSS', 35.096679, 137.166421, '愛知県豊田市川端町 ｜ 精度B ｜ 住所地域代表点', ''],
  ['プライマリーSC', 35.2700, 136.2500, '滋賀県彦根市 ｜ 精度C ｜ 市代表点', ''],
  ['メジェール岐阜瑞穂FC', 35.4300, 136.6700, '岐阜県瑞穂市宮田300-2 ｜ 精度C ｜ 住所付近', ''],
  ['ユニオンSA', 35.1740, 136.9460, '名古屋市千種区・昭和区・東区・中区 ｜ 精度C ｜ 活動地域代表点', 'http://union-sa.nagoya/about'],
  ['ラランジャ豊川', 34.8260, 137.3800, '愛知県豊川市 ｜ 精度C ｜ 市代表点', ''],
  ['ロべッシャータ', 35.0100, 135.9200, '滋賀県大津市・草津市・栗東市・守山市 ｜ 精度D ｜ 活動地域代表点', ''],
  ['三日月倶楽部', 35.1160, 136.8380, '名古屋市中川区一色新町1-601 ｜ 精度B ｜ 住所付近', 'https://mikazukiclub.com/'],
  ['京都大塚SS', 35.0116, 135.7681, '京都府京都市 ｜ 精度D ｜ 市代表点（活動拠点未確認）', ''],
  ['光城11FC', 35.2098935, 136.9042295, '名古屋市北区光音寺町4-1（光城小学校） ｜ 精度A ｜ 活動拠点', ''],
  ['加木屋南SC', 34.980972, 136.914299, '愛知県東海市加木屋町泡池2（加木屋南小学校） ｜ 精度A ｜ 活動拠点', ''],
  ['名古屋グランパス', 35.1700, 136.9000, '名古屋市 ｜ 精度C ｜ 市代表点（U-12拠点未特定）', 'https://nagoya-grampus.jp/'],
  ['岐南SSS', 35.3890, 136.7750, '岐阜県羽島郡岐南町 ｜ 精度C ｜ 町代表点', ''],
  ['弥富JSS', 35.1000, 136.7200, '愛知県弥富市 ｜ 精度C ｜ 市代表点（複数グラウンド活動）', 'https://yatomijss.localinfo.jp/'],
  ['愛知FC', 35.1200, 136.8800, '名古屋市中川区 ｜ 精度C ｜ 活動地代表点', ''],
  ['愛知FC一宮', 35.3250, 136.8650, '愛知県一宮市千秋町浮野字西望戸5 ｜ 精度B ｜ 住所付近', ''],
  ['河瀬FC', 35.2740, 136.2590, '滋賀県彦根市 ｜ 精度C ｜ 市代表点', ''],
  ['瀬戸SC', 35.2230, 137.0840, '愛知県瀬戸市 ｜ 精度C ｜ 市代表点（複数会場活動）', 'https://www.setosc.com/'],
  ['羽束師JFC', 34.9400, 135.7300, '京都府京都市伏見区周辺 ｜ 精度D ｜ 地域代表点', ''],
  ['貴生川SSS', 34.9660, 136.1700, '滋賀県甲賀市 ｜ 精度C ｜ 市代表点', ''],
  ['鵜SSS', 35.3815, 136.9430, '小伊木グラウンドを主な練習場所として確認。6～9月は鵜沼第一小学校 ｜ 精度B ｜ 複数活動場所', ''],
];

/* ---------------- seed data (match records, 戦績.csv より) ---------------- */
// REPLO 戦(2026-06-06 U-7 0-3 敗)は座標未確定のREPLO地点が存在しないため未収録
const SEED_MATCHES = [
  ['FC golazo gol一宮', '2026-04-12', 'U-8', '13-1', '勝'],
  ['FC golazo gol一宮', '2026-04-12', 'U-7', '7-2', '勝'],
  ['Hikari FC', '2026-04-18', 'U-6', '0-17', '敗'],
  ['Hikari FC', '2026-04-18', 'U-7', '1-7', '敗'],
  ['HAPPINESS', '2026-04-29', 'U-7', '33-0', '勝'],
  ['HAPPINESS', '2026-04-29', 'U-8', '8-1', '勝'],
  ['FC Toyoake', '2026-05-02', 'U-7', '29-0', '勝'],
  ['FC Toyoake', '2026-05-02', 'U-8', '33-1', '勝'],
  ['安城北部FC', '2026-05-03', 'U-8', '2-0', '勝'],
  ['FC SAMURAI', '2026-05-03', 'U-8', '9-0', '勝'],
  ['安城北部FC', '2026-05-03', 'U-8', '0-2', '敗'],
  ['FCヴェルダン', '2026-05-17', 'U-7', '20-4', '勝'],
  ['小坂井FC', '2026-05-31', 'U-7', '3-1', '勝'],
  ['アレグリード', '2026-05-31', 'U-7', '1-2', '敗'],
  ['刈谷トラヴェッソSC', '2026-05-31', 'U-7', '9-0', '勝'],
  ['アレグリード', '2026-05-31', 'U-7', '5-1', '勝'],
  ['FC SIRIUS', '2026-05-31', 'U-7', '0-1', '敗'],
  ['刈谷トラヴェッソSC', '2026-05-31', 'U-7', '1-0', '勝'],
  ['アレグリード', '2026-05-31', 'U-7', '2-1', '勝'],
  ['小坂井FC', '2026-05-31', 'U-7', '6-0', '勝'],
  ['アレグリード', '2026-05-31', 'U-7', '0-1', '敗'],
  ['FC SIRIUS', '2026-05-31', 'U-7', '1-0', '勝'],
  ['SAGARA FC', '2026-06-06', 'U-7', '8-0', '勝'],
  ['聖隷JFC', '2026-06-06', 'U-7', '4-0', '勝'],
  ['キューズFC', '2026-06-06', 'U-7', '0-2', '敗'],
  ['テンマSC', '2026-06-06', 'U-7', '1-1', '分'],
  ['駿東FC', '2026-06-06', 'U-7', '0-1', '敗'],
  ['81FC刈谷', '2026-06-06', 'U-7', '0-1', '敗'],
  ['聖隷JFC', '2026-06-06', 'U-7', '5-1', '勝'],
  ['SAGARA FC', '2026-06-06', 'U-7', '1-0', '勝'],
  ['駿東FC', '2026-06-06', 'U-7', '0-1', '敗'],
  ['シルフィードFC', '2026-06-07', 'U-8', '1-1', '分'],
  ['デラサル', '2026-06-07', 'U-8', '1-2', '敗'],
  ['シルフィードFC', '2026-06-07', 'U-8', '3-7', '敗'],
  ['シルフィードFC', '2026-06-07', 'U-8', '6-2', '勝'],
  ['旭FC', '2026-06-13', 'U-7', '10-0', '勝'],
  ['Cグロッソ知多SC', '2026-06-13', 'U-7', '7-0', '勝'],
  ['安城北部FC', '2026-06-13', 'U-7', '12-1', '勝'],
  ['MFC.VOICE', '2026-06-13', 'U-7', '1-2', '敗'],
  ['MFC.VOICE', '2026-07-04', 'U-7', '6-0', '勝'],
  ['FC ALONZA', '2026-07-04', 'U-7', '3-1', '勝'],
  ['デラサル', '2026-07-04', 'U-7', '6-1', '勝'],
  ['大山田SSS', '2026-07-04', 'U-7', '10-0', '勝'],
  ['碧南FC', '2026-07-11', 'U-7', '5-1', '勝'],
  ['八事FC', '2026-07-11', 'U-7', '1-2', '敗'],
  ['FCホッツ', '2026-07-11', 'U-7', '2-0', '勝'],
  ['FCベルテックス', '2026-07-12', 'U-7', '3-0', '勝'],
  ['ネクサスNAGOYA', '2026-07-12', 'U-7', '2-0', '勝'],
  ['つつじが丘FC', '2026-07-12', 'U-7', '1-1', '分'],
  ['CHUKYO JFC', '2026-07-12', 'U-7', '2-1', '勝'],
  ['八事FC', '2026-07-12', 'U-7', '0-1', '敗'],
  ['瀬戸FC', '2026-07-26', 'U-7', '4-0', '勝'],
  ['VIDA FC', '2026-07-26', 'U-7', '2-0', '勝'],
  ['岡崎西SSS', '2026-07-26', 'U-7', '0-1', '敗'],
  ['尾西FC', '2026-07-26', 'U-7', '2-0', '勝'],
  ['岡崎西SSS', '2026-08-01', 'U-7', '3-3', '分'],
  ['サンリッチAMARO', '2026-08-01', 'U-7', '5-3', '勝'],
  ['サンリッチAMARO', '2026-08-01', 'U-7', '15-0', '勝'],
  ['FCベルテックス', '2026-08-01', 'U-7', '8-1', '勝'],
  ['大森FC', '2026-08-01', 'U-8', '3-2', '勝'],
  ['ゼラス安城FC', '2026-08-01', 'U-8', '2-7', '敗'],
  ['サンリッチAMARO', '2026-08-01', 'U-8', '0-12', '敗'],
  ['岐阜K-VAMOS', '2026-08-01', 'U-8', '12-0', '勝'],
  ['豊田AFC', '2026-08-01', 'U-8', '2-7', '敗'],
];

/* ---------------- initial marker rendering ---------------- */
function renderInitialMarkersInBatches(list, batchSize=24){
  return new Promise(resolve=>{
    let index=0;
    const run=()=>{
      const end=Math.min(index+batchSize,list.length);
      for(;index<end;index++) renderMarker(list[index]);
      if(index<list.length){
        requestAnimationFrame(run);
      }else{
        resolve();
      }
    };
    requestAnimationFrame(run);
  });
}


/* ---------------- initialization performance diagnostics ---------------- */
// 計測のみを行い、初期化順序・表示内容・データ更新動作は変更しない。
const __siriusInitPerf = (() => {
  const startedAt = performance.now();
  const rows = [];
  const start = label => ({label, at:performance.now()});
  const end = token => {
    const row = {処理:token.label, ms:Math.round((performance.now()-token.at)*10)/10};
    rows.push(row);
    console.info('[SIRIUS INIT PERF]', row);
  };
  const measure = async (label, fn) => {
    const token = start(label);
    try { return await fn(); }
    finally { end(token); }
  };
  const report = () => {
    const total = Math.round((performance.now()-startedAt)*10)/10;
    console.groupCollapsed('[SIRIUS INIT PERF] 初期化計測結果 ('+total+' ms)');
    console.table(rows);
    console.info('初期化開始からの経過:', total, 'ms');
    const nav = performance.getEntriesByType('navigation')[0];
    const paints = performance.getEntriesByType('paint');
    if(nav) console.info('Navigation:', {domContentLoaded:Math.round(nav.domContentLoadedEventEnd-nav.startTime), load:Math.round(nav.loadEventEnd-nav.startTime), transferSize:nav.transferSize});
    if(paints.length) console.table(paints.map(p=>({項目:p.name, ms:Math.round(p.startTime)})));
    console.groupEnd();
  };
  return {start,end,measure,report};
})();

/* ---------------- init ---------------- */
(async function init(){
  // 保存済み会場メモを同期的に復元し、初期表示から利用できるようにする。
  try{ loadGroundMemoPosts(); }catch(e){ console.warn('cached ground memo load failed',e); }

  // 試合予定は既存の戦績・地図処理とは独立して取得する。
  try{
    const upcomingStarted = __siriusInitPerf.start('試合予定API（非同期）');
    loadSiriusUpcomingMatches().finally(()=>__siriusInitPerf.end(upcomingStarted));
  }catch(e){ console.error('SIRIUS upcoming schedule load failed',e); }

  // 試合CSVはチームデータ・マーカーの初期化と独立しているため、最初に取得を開始する。
  // CSV取得完了は後段の会場マスター適用後まで待ち、既存の会場名解決順序を維持する。
  const parallelDataStarted = __siriusInitPerf.start('試合CSV取得（先行・初期化と並行）');
  const parallelDataPromise = getPublishedMatchRows();
  // 取得完了時点で計測を閉じる。成功・失敗の両方を処理し、後段のawaitには元のPromiseを使う。
  parallelDataPromise.then(
    ()=>__siriusInitPerf.end(parallelDataStarted),
    ()=>__siriusInitPerf.end(parallelDataStarted)
  );

  // まずチームを即時表示。外部CSV/グラウンド取得でエラーが起きても、
  // 地図本体が「0地点」のまま止まらないようにする。
  try{ await __siriusInitPerf.measure('保存済みチームデータ読込',()=>loadPersisted()); }catch(e){ console.error('persist load failed',e); }
  try{ await __siriusInitPerf.measure('未登録対戦相手データ読込',()=>loadUnmatchedOpponents()); }catch(e){ console.error('unmatched opponent load failed',e); }

  try{
    if(points.length===0){
      SEED_DATA.forEach(([name,lat,lng,note,url])=>{
        const p={id:nextId++,name:name.trim(),lat:Number(lat),lng:Number(lng),note:note||'',matches:[],url:url||''};
        points.push(p);
      });
    } else {
      // 保存済みの地図データがある場合も、今回追加された必須地点が欠落していれば補完する。
      // 既存地点やユーザーの座標・メモは上書きしない。
      const yatomijssSeed = SEED_DATA.find(row => String(row[0]).trim() === '弥富JSS');
      const hasYatomijss = points.some(p => String(p.name || '').trim() === '弥富JSS');
      if(yatomijssSeed && !hasYatomijss){
        const [name,lat,lng,note,url] = yatomijssSeed;
        points.push({id:nextId++,name:name.trim(),lat:Number(lat),lng:Number(lng),note:note||'',matches:[],url:url||''});
        persist();
      }
    }
    // マーカー生成を分割し、ブラウザの描画を途中で止めない。
    await __siriusInitPerf.measure('初期マーカー生成 ('+points.length+'件)',()=>renderInitialMarkersInBatches(points));
  }catch(e){
    console.error('initial marker initialization failed',e);
    toast('チーム初期データの表示に失敗しました');
  }

  try{
    deconflictCoordinates(points);
    points.forEach(p=>{ const m=markers[p.id]; if(m) m.setLatLng([p.lat,p.lng]); });
  }catch(e){ console.error('coordinate adjustment failed',e); }

  // ネットワーク処理の前に、チーム一覧と地図を確定表示する。
  const initialUiToken = __siriusInitPerf.start('初期チーム一覧・地図UI反映');
  renderList();
  updateGuide();
  fixMapSize();
  if(points.length){
    try{ map.fitBounds(L.latLngBounds(points.map(p=>[p.lat,p.lng])), {padding:[40,40]}); }catch(e){ console.error('map fit failed',e); }
  }
  __siriusInitPerf.end(initialUiToken);

  try{
    // 試合CSVの取得は初期化冒頭で先行開始済み。importRows() は会場マスター確定後に実行する。
    // 会場カタログは未登録会場の補助表示にのみ使用するため、初期化完了を待たず後続処理で遅延取得する。
    // plotUnregisteredGroundCandidates() が必要時に loadSiriusGroundCatalog() を呼び出す。

    const groundsOk = await __siriusInitPerf.measure('グラウンドマスタ取得',()=>loadGroundsFromSheet());
    const matchRows = await __siriusInitPerf.measure(
      '試合CSV取得',
      ()=>parallelDataPromise
    );
    const liveOk = await __siriusInitPerf.measure('試合データ取込',()=>loadMatchesFromSheet({silent:true, rows:matchRows}));
    if(groundsOk){
      await __siriusInitPerf.measure('会場履歴再紐付け',()=>rebuildGroundMatchLinksAndFindUnknowns());
      await __siriusInitPerf.measure('グラウンドマーカー更新',()=>refreshGroundMarkers());
      // 予定APIがグラウンド読込より先に完了していても、ここで予定会場を取り込む。
      if(typeof addUpcomingGroundCandidates==='function' && Array.isArray(siriusUpcomingMatches)) addUpcomingGroundCandidates(siriusUpcomingMatches);
      // 試合オブジェクトに会場が保持されていない場合に備え、公開CSV自体からも会場列を走査する。
      const venueScan = await __siriusInitPerf.measure('公開CSVの未登録会場走査',()=>discoverUnregisteredGroundsFromPublishedCsv());
      if(venueScan.ok && venueScan.venueColumn){
        // CSV走査で見つかった未登録会場も仮ピン検索の対象にする。
        void plotUnregisteredGroundCandidates(15);
      }else if(venueScan.ok){
        console.warn('未登録会場の位置検索は保留しました。公開CSVに会場列がないため、会場情報の取得元を確認してください。');
      }
    }

    const hasImportedMatches = points.some(p=>(p.matches||[]).length>0);
    if((!liveOk || !hasImportedMatches) && points.every(p=>(p.matches||[]).length===0)){
      SEED_MATCHES.forEach(([team,date,category,score,result])=>{
        // 古いサンプルの「FC SIRIUS」戦績にはA/Bの区分がないため、
        // 対外試合のサンプル戦績として誤集計しない。
        if(isSiriusTeamName(team)){
          console.warn('A/B等の区分が不明なSIRIUS内戦績サンプルを対外戦績から除外:', team, date, category, score);
          return;
        }
        const p=points.find(pp=>pp.name===team);
        if(p) addMatch(p.id,{date,category,score,result},{silent:true});
      });
      points.forEach(p=>{
        const marker=markers[p.id];
        if(marker){
          marker.setPopupContent(popupHtml(p));
          const v=teamVisual(p.matches);
          marker.setIcon(makeIcon(p.id===selectedId,v.color,v.skull));
        }
      });
    }
  }catch(e){
    console.error('external data initialization failed',e);
    toast('外部データ取得に失敗しました。基本データを表示しています');
  }

  try{ persist(); }catch(e){ console.error('persist failed',e); }
  if(typeof refreshYearOptions === 'function') refreshYearOptions();
  renderList();
  updateGuide();
  fixMapSize();
  setTimeout(fixMapSize,200);
  setTimeout(declutterLabels,400);
  __siriusInitPerf.report();

  // 会場メモの最新化は初期化完了後に行い、画面表示を待たせない。
  const memoRefreshToken=__siriusInitPerf.start('会場メモCSV（バックグラウンド更新）');
  void loadGroundMemosFromSheet().finally(()=>__siriusInitPerf.end(memoRefreshToken));
})();
