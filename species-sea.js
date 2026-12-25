// うみの すいそうに来る 海水の いきもの 20種と、フロスで ふえる サンゴ・岩のデータ。書き方は species.js と同じ。
// since: この日の記録から抽選に入る。あとから種類を足すときは、足した日を since にすると 前の日の すいそうが変わらない。
(function (root) {
  'use strict';

  const SEA_FROM = '2026-12-27';

  const SEA_SPECIES = [
    // ---- よく くる（8） ----
    {
      id: 'clownfish', name: 'カクレクマノミ', sci: 'Amphiprion ocellaris', tier: 'common',
      home: 'おきなわ・とうなんアジア', cm: 8, zone: 'mid', size: 2.2,
      note: 'イソギンチャクの なかに かくれて くらすよ。',
      art: { hT: 17, hB: 17, tb: 8, tail: 'round', tf: 12, dorsal: 'long', anal: 'rear', base: '#ff8a1f', back: '#f26a10', fin: '#ff7d14', finEdge: '#1a1a1a',
        pattern: [{ t: 'bands', xs: [30, 56, 82], w: 12, color: '#1a1a1a', slant: 2 }, { t: 'bands', xs: [30, 56, 82], w: 8, color: '#fff', slant: 2 }] },
    },
    {
      id: 'chromis', name: 'デバスズメダイ', sci: 'Chromis viridis', tier: 'common',
      home: 'おきなわ・たいへいよう', cm: 8, zone: 'mid', size: 1.9,
      note: 'みずいろに きらきら ひかる。サンゴの まわりに むれるよ。',
      art: { hT: 15, hB: 15, tb: 5, tail: 'fork', tf: 15, dorsal: 'long', anal: 'rear', base: '#8fe6dc', back: '#3fc0c4', fin: '#8fe0e0', sheen: true },
    },
    {
      id: 'damsel', name: 'ルリスズメダイ', sci: 'Chrysiptera cyanea', tier: 'common',
      home: 'おきなわ・たいへいよう', cm: 7, zone: 'mid', size: 1.8,
      note: 'まっさおな からだ。「うみの ほうせき」みたいだね。',
      art: { hT: 13, hB: 13, tb: 5, tail: 'fork', tf: 11, dorsal: 'long', anal: 'rear', base: '#1f6bff', back: '#0f3fd0', fin: '#2f7cff', sheen: true,
        pattern: [{ t: 'stripe', y: -3, h: 1.6, x0: 8, x1: 24, color: '#0a1040' }] },
    },
    {
      id: 'firefish', name: 'ハタタテハゼ', sci: 'Nemateleotris magnifica', tier: 'common',
      home: 'おきなわ・たいへいよう', cm: 8, zone: 'mid', size: 2.1,
      note: 'せなかの ながい ひれを ぴこぴこ うごかすよ。',
      art: { hT: 8, hB: 8, tb: 5, tail: 'round', tf: 11, dorsal: 'spike', anal: 'long', fin: '#d8452a', grad: ['#f8f0c8', '#fdf6e6', '#ffb080', '#d83a24', '#7a1a1a'] },
    },
    {
      id: 'yellowtang', name: 'キイロハギ', sci: 'Zebrasoma flavescens', tier: 'common',
      home: 'ハワイ・たいへいよう', cm: 20, zone: 'mid', size: 2.5,
      note: 'レモンみたいに まっきいろ。いわの コケを たべるよ。',
      art: { hT: 26, hB: 26, tb: 6, nose: 6, ped: 88, hx: 0.5, tail: 'fork', tf: 15, dorsal: 'long', anal: 'long', base: '#ffe02a', back: '#ffd000', fin: '#ffd61a',
        pattern: [{ t: 'stripe', y: 0, h: 3, x0: 78, x1: 90, color: '#fff' }] },
    },
    {
      id: 'dascyllus', name: 'ミスジリュウキュウスズメダイ', sci: 'Dascyllus aruanus', tier: 'common',
      home: 'おきなわ・たいへいよう', cm: 8, zone: 'mid', size: 1.9,
      note: 'しろと くろの しましま。えだの サンゴが おうちだよ。',
      art: { hT: 21, hB: 20, tb: 7, tail: 'fork', tf: 12, dorsal: 'long', anal: 'rear', base: '#fafafa', back: '#e8ecee', fin: '#2a2a2e', tailGrad: ['#ffffff', '#dde6ea'],
        pattern: [{ t: 'bands', xs: [22, 48, 74], w: 12, color: '#17171b', slant: 4 }] },
    },
    {
      id: 'anthias', name: 'キンギョハナダイ', sci: 'Pseudanthias squamipinnis', tier: 'common',
      home: 'にほん・おきなわ', cm: 12, zone: 'top', size: 2.1,
      note: 'きんぎょに にた オレンジいろ。みんな めすで うまれるよ。',
      art: { hT: 14, hB: 14, tb: 5, tail: 'lyre', tf: 12, dorsal: 'long', anal: 'rear', base: '#ffa04a', back: '#ff7a3a', fin: '#ff8f5a',
        pattern: [{ t: 'poly', pts: [[16, -2], [34, 4], [34, 7], [16, 1]], color: '#b85ad8' }] },
    },
    {
      id: 'cleanershrimp', name: 'アカシマシラヒゲエビ', sci: 'Lysmata amboinensis', tier: 'common', kind: 'shrimp',
      home: 'おきなわ・たいへいよう', cm: 6, zone: 'bottom', size: 1.9,
      note: 'さかなの からだを おそうじする エビ。しろい ひげが ながいよ。',
      art: { base: '#ffd9a0', bands: '#e0322e', antenna: '#fff' },
    },
    // ---- めずらしい（7） ----
    {
      id: 'bluetang', name: 'ナンヨウハギ', sci: 'Paracanthurus hepatus', tier: 'rare',
      home: 'おきなわ・たいへいよう', cm: 25, zone: 'mid', size: 2.8,
      note: 'あおい からだに きいろい しっぽ。ねむるときは よこに なるよ。',
      art: { hT: 21, hB: 21, tb: 6, hx: 0.45, tail: 'fork', tf: 16, dorsal: 'long', anal: 'long', base: '#2461f0', back: '#1a49cf', fin: '#173aa8', tailGrad: ['#ffd800', '#ffe83a'], pecColor: '#ffd800',
        pattern: [{ t: 'poly', pts: [[26, -8], [44, -17], [92, -12], [92, 2], [78, 8], [52, 7], [36, 2]], color: '#0c1440' }, { t: 'ellipse', cx: 52, cy: -3, rx: 10, ry: 4.5, color: '#2461f0' }, { t: 'poly', pts: [[90, -5], [76, 0], [90, 5]], color: '#ffd800' }] },
    },
    {
      id: 'threadfin', name: 'トゲチョウチョウウオ', sci: 'Chaetodon auriga', tier: 'rare',
      home: 'にほん・おきなわ', cm: 20, zone: 'mid', size: 2.5,
      note: 'ほそい くちで いわの すきまの えさを たべるよ。',
      art: { hT: 26, hB: 24, tb: 6, nose: 4, hx: 0.55, tail: 'round', tf: 11, dorsal: 'long', anal: 'long', fin: '#ffcf1a', grad: ['#fff', '#fff', '#fff', '#ffd83a', '#ffc400'],
        pattern: [{ t: 'poly', pts: [[30, -24], [62, 4], [60, 6], [28, -21]], color: '#98a0a8' }, { t: 'poly', pts: [[40, -27], [72, 2], [70, 4], [38, -25]], color: '#98a0a8' }, { t: 'poly', pts: [[44, 24], [68, 4], [70, 6], [48, 26]], color: '#98a0a8' }, { t: 'bands', xs: [19], w: 7, color: '#17171b', slant: 3 }, { t: 'ellipse', cx: 80, cy: -10, rx: 3.4, ry: 3, color: '#17171b' }] },
    },
    {
      id: 'heniochus', name: 'ハタタテダイ', sci: 'Heniochus acuminatus', tier: 'rare',
      home: 'にほん・おきなわ', cm: 20, zone: 'mid', size: 2.6,
      note: 'せなかの ひれが はたみたいに ながく のびるよ。',
      art: { hT: 25, hB: 24, tb: 6, nose: 6, hx: 0.5, tail: 'round', tf: 11, dorsal: 'banner', anal: 'rear', base: '#fdfdfb', back: '#eef0f0', fin: '#ffd21a',
        pattern: [{ t: 'bands', xs: [36, 74], w: 14, color: '#17171b', slant: -7 }] },
    },
    {
      id: 'mandarin', name: 'マンダリンフィッシュ（ニシキテグリ）', sci: 'Synchiropus splendidus', tier: 'rare',
      home: 'おきなわ・とうなんアジア', cm: 6, zone: 'bottom', size: 2.2,
      note: 'あおと オレンジの ぐるぐる もよう。いわの あいだを あるくよ。',
      art: { hT: 13, hB: 12, tb: 6, hx: 0.3, tail: 'round', tf: 13, dorsal: 'sail', anal: 'long', base: '#ff8426', back: '#f0701a', fin: '#2468e0', finEdge: '#ff8426', pectoral: true, eyeColor: '#ff5a2a',
        pattern: [{ t: 'waves', x0: 10, x1: 88, y0: -10, dy: 5, n: 5, color: '#1a50d8', w: 2.4 }] },
    },
    {
      id: 'gramma', name: 'ロイヤルグラマ', sci: 'Gramma loreto', tier: 'rare',
      home: 'カリブかい', cm: 8, zone: 'mid', size: 2.0,
      note: 'まえは むらさき、うしろは きいろ。ふたつの いろの さかなだよ。',
      art: { hT: 13, hB: 13, tb: 6, tail: 'fork', tf: 11, dorsal: 'long', anal: 'rear', fin: '#c85ad0', grad: ['#a02ad0', '#a02ad0', '#c84aa0', '#ffc820', '#ffd820'], tailGrad: ['#ffd820', '#ffe04a'] },
    },
    {
      id: 'cleanerwrasse', name: 'ホンソメワケベラ', sci: 'Labroides dimidiatus', tier: 'rare',
      home: 'にほん・おきなわ', cm: 10, zone: 'mid', size: 2.0,
      note: 'おおきな さかなの くちの なかまで おそうじするよ。',
      art: { hT: 8, hB: 8, tb: 6, tail: 'round', tf: 9, dorsal: 'long', anal: 'long', fin: '#7ec8f4', grad: ['#fff2c0', '#e8f2f0', '#7ec8f4', '#4aa8f0'],
        pattern: [{ t: 'poly', pts: [[8, -2], [40, -3], [90, -6], [90, 5], [40, 1], [8, 0]], color: '#101018' }], tailPattern: [{ y: -5, h: 10, color: '#101018' }] },
    },
    {
      id: 'flameangel', name: 'フレームエンゼルフィッシュ', sci: 'Centropyge loriculus', tier: 'rare',
      home: 'ハワイ・たいへいよう', cm: 10, zone: 'mid', size: 2.1,
      note: 'ほのおみたいな まっかな からだに くろい しまもよう。',
      art: { hT: 18, hB: 18, tb: 7, hx: 0.45, tail: 'round', tf: 12, dorsal: 'long', anal: 'long', base: '#ff5a1a', back: '#e8261a', fin: '#e8321a', finEdge: '#2a3ad0',
        pattern: [{ t: 'ellipse', cx: 56, cy: 2, rx: 24, ry: 12, color: '#ff9a1a' }, { t: 'bands', xs: [34, 47, 58, 69], w: 3.6, color: '#17171b' }] },
    },
    // ---- とっても めずらしい（3） ----
    {
      id: 'emperor', name: 'タテジマキンチャクダイ', sci: 'Pomacanthus imperator', tier: 'superRare',
      home: 'おきなわ・たいへいよう', cm: 38, zone: 'mid', size: 3.2,
      note: 'こどもの ときは うずまき もよう。おとなに なると しましまだよ。',
      art: { hT: 26, hB: 26, tb: 9, hx: 0.45, tail: 'round', tf: 14, dorsal: 'long', anal: 'long', base: '#2456c8', back: '#1c46a8', fin: '#1f3a9a', tailGrad: ['#ffb81a', '#ffd23a'],
        pattern: [{ t: 'hstripes', ys: [-21, -15, -9, -3, 3, 9, 15, 21], h: 2.6, x0: 34, x1: 90, color: '#ffd23a' }, { t: 'bands', xs: [21], w: 9, color: '#101430', slant: 2 }, { t: 'nose', x1: 14, color: '#dfe8f0' }, { t: 'bands', xs: [35], w: 8, color: '#101430', slant: -3 }] },
    },
    {
      id: 'clowntrigger', name: 'モンガラカワハギ', sci: 'Balistoides conspicillum', tier: 'superRare',
      home: 'おきなわ・たいへいよう', cm: 45, zone: 'mid', size: 3.2,
      note: 'おなかの しろい みずたまと きいろい くちが めじるし。',
      art: { hT: 22, hB: 23, tb: 6, hx: 0.5, tail: 'round', tf: 12, dorsal: 'rear', anal: 'rear', base: '#1c1c28', back: '#1c1c28', fin: '#f0e8a0', eyeY: -9,
        pattern: [{ t: 'ellipse', cx: 50, cy: -19, rx: 18, ry: 7, color: '#d8c84a' }, ...[[34, 8], [47, 5], [60, 7], [73, 5], [40, 17], [54, 16], [67, 14]].map(([cx, cy]) => ({ t: 'ellipse', cx, cy, rx: 5, ry: 4.4, color: '#fff' })), { t: 'nose', x1: 14, color: '#ff9a1a' }] },
    },
    {
      id: 'lionfish', name: 'ハナミノカサゴ', sci: 'Pterois volitans', tier: 'superRare', kind: 'lionfish',
      home: 'にほん・おきなわ', cm: 38, zone: 'mid', size: 3.3,
      note: 'ひらひらの ひれが きれい。でも とげに どくが あるよ。',
      art: { base: '#fff0e0', stripe: '#a8301e' },
    },
    // ---- とくべつな おきゃくさん（両方の れんぞくで来る） ----
    {
      id: 'seahorse', name: 'クロウミウマ（タツノオトシゴ）', sci: 'Hippocampus kuda', tier: 'milestone', streak: 21, kind: 'seahorse',
      home: 'にほん・おきなわ', cm: 17, zone: 'bottom', size: 3.0,
      note: 'たって およぐ さかな。おとうさんの おなかで あかちゃんを そだてるよ。',
      art: { base: '#f2c23a', dark: '#c8901a' },
    },
    {
      id: 'reefshark', name: 'ツマグロ（サメ）', sci: 'Carcharhinus melanopterus', tier: 'milestone', streak: 60,
      home: 'おきなわ・たいへいよう', cm: 160, zone: 'top', size: 5.4,
      note: 'ひれの さきが くろい サメ。すいぞくかんの にんきものだよ。',
      art: { hT: 11, hB: 10, tb: 3.5, nose: 2, ped: 100, hx: 0.38, tail: 'shark', tf: 20, dorsal: 'shark', anal: 'shark', base: '#c8c4b8', back: '#8a8474', fin: '#928c7c', eyeY: -3,
        pattern: [{ t: 'belly', y: 3, x0: 0, x1: 104, color: '#f4f2ea' }, ...[26, 29, 32].map(x => ({ t: 'poly', pts: [[x, -4], [x + 0.9, -4], [x + 2, 4], [x + 1.1, 4]], color: '#6a6658' }))] },
    },
  ].map(sp => Object.assign(sp, { water: 'sea', since: SEA_FROM }));

  // うみの日の フロスで ふえる サンゴ・岩
  const CORALS = [
    { id: 'acropora', name: 'ミドリイシ', size: 2.6 },
    { id: 'brain', name: 'ノウサンゴ', size: 2.2 },
    { id: 'toadstool', name: 'ウミキノコ', size: 2.4 },
    { id: 'anemone', name: 'イソギンチャク', size: 2.6 },
    { id: 'seafan', name: 'ウミウチワ', size: 3.0 },
    { id: 'starpolyp', name: 'スターポリプ', size: 1.9 },
    { id: 'liverock', name: 'ライブロック', size: 2.2 },
  ].map(c => Object.assign(c, { water: 'sea' }));

  const SeaSpecies = { SEA_FROM, SEA_SPECIES, CORALS };
  if (typeof module !== 'undefined' && module.exports) module.exports = SeaSpecies;
  else root.SeaSpecies = SeaSpecies;
})(this);
