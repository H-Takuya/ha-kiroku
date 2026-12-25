// 実行: node --test
const test = require('node:test');
const assert = require('node:assert');
const Aquarium = require('../aquarium.js');

function days(start, n, fn) {
  const data = {};
  for (let i = 0; i < n; i++) data[Aquarium.addDays(start, i)] = fn(i);
  return data;
}

test('はみがきで さかな1ぴき、フロスで かざり1こ', () => {
  const aq = Aquarium.computeAquarium({
    '2026-10-01': { brush: true, floss: true },
    '2026-10-02': { brush: true },
    '2026-10-03': { floss: true },
  }, '2026-10-03');
  assert.strictEqual(aq.currentMonth.creatures.length, 2);
  assert.strictEqual(aq.currentMonth.decos.length, 2);
  assert.strictEqual(aq.totalCreatures, 2);
});

test('同じ記録なら何度計算しても同じ いきものが来る', () => {
  const data = days('2026-01-01', 120, i => ({ brush: true, floss: i % 3 !== 0 }));
  assert.deepStrictEqual(Aquarium.computeAquarium(data, '2026-12-31'), Aquarium.computeAquarium(data, '2026-12-31'));
});

test('未来の日付・メモだけの日は数えない', () => {
  const aq = Aquarium.computeAquarium({
    '2026-10-01': { brush: false, floss: false, memo: 'x' },
    '2026-10-02': { brush: true },
    '2099-01-01': { brush: true, floss: true },
  }, '2026-10-02');
  assert.deepStrictEqual(Object.keys(aq.days), ['2026-10-02']);
});

test('両方の れんぞく 7・14・30日で とくべつな おきゃくさんが来る', () => {
  const aq = Aquarium.computeAquarium(days('2026-01-01', 30, () => ({ brush: true, floss: true })), '2026-01-30');
  const visitors = aq.currentMonth.creatures.filter(c => c.tier === 'milestone').map(c => c.id);
  assert.deepStrictEqual(visitors, ['clownloach', 'glasscat', 'discus']);
});

test('れんぞくが とぎれたら つぎの おきゃくさんまでの日数も もどる', () => {
  const aq = Aquarium.computeAquarium(days('2026-01-01', 5, () => ({ brush: true, floss: true })), '2026-01-10');
  assert.strictEqual(aq.completeStreak, 0);
  assert.strictEqual(aq.nextMilestone.remaining, 7);
});

test('月ごとに すいそうが分かれ、毎日みがいた月は 👑（パーフェクト）', () => {
  const data = days('2026-09-01', 30, () => ({ brush: true }));
  data['2026-08-15'] = { brush: true };
  const aq = Aquarium.computeAquarium(data, '2026-10-05');
  assert.deepStrictEqual(aq.pastMonths.map(m => [m.key, m.perfect]), [['2026-09', true], ['2026-08', false]]);
  assert.strictEqual(aq.currentMonth.key, '2026-10');
  assert.strictEqual(aq.currentMonth.creatures.length, 0);
});

test('両方できる方が めずらしい いきものが 多く来る', () => {
  const count = fn => {
    const aq = Aquarium.computeAquarium(days('2026-01-01', 365, fn), '2026-12-31');
    return Object.values(aq.months).flatMap(m => m.creatures).filter(c => c.tier === 'rare' || c.tier === 'superRare').length;
  };
  assert.ok(count(() => ({ brush: true, floss: true })) > count(() => ({ brush: true })));
});

test('ずかんは 淡水34種と 海水20種で、id と 名前が かさならない', () => {
  const SPECIES = Aquarium.ALL_CREATURES;
  assert.strictEqual(SPECIES.length, 54);
  assert.strictEqual(SPECIES.filter(s => s.water === 'sea').length, 20);
  assert.strictEqual(new Set(SPECIES.map(s => s.id)).size, 54);
  assert.strictEqual(new Set(SPECIES.map(s => s.name)).size, 54);
  assert.deepStrictEqual(Aquarium.MILESTONES.map(s => s.streak), [7, 14, 21, 30, 60, 100]);
});

test('ぜんぶの さかなと 水草が SVG で かける', () => {
  const FishArt = require('../fishart.js');
  const SPECIES = Aquarium.ALL_CREATURES;
  const PLANTS = Aquarium.PLANTS.concat(Aquarium.CORALS);
  SPECIES.forEach(sp => {
    const svg = FishArt.drawFish(sp, '7');
    assert.match(svg, /^<svg[\s\S]*<\/svg>$/, sp.id);
    assert.doesNotMatch(svg, /NaN|undefined/, sp.id);
  });
  PLANTS.forEach(p => assert.doesNotMatch(FishArt.drawPlant(p.id), /NaN|undefined/, p.id));
  PLANTS.forEach(p => assert.ok(FishArt.drawPlant(p.id).length > 200, p.id));
  ['fresh', 'sea'].forEach(w => assert.doesNotMatch(FishArt.drawTankBackground('1', w), /NaN|undefined/));
});

const NEW = Aquarium.NEW_RULES_FROM;

test('新しい抽選では、フロスを あとから足しても 朝の さかなは変わらない', () => {
  for (let i = 0; i < 365; i++) {
    const d = Aquarium.addDays(NEW, i);
    const only = Aquarium.computeAquarium({ [d]: { brush: true } }, d).days[d].arrivals;
    const both = Aquarium.computeAquarium({ [d]: { brush: true, floss: true } }, d).days[d];
    assert.deepStrictEqual(both.arrivals[0], only[0]);
    assert.strictEqual(only[0].id, Aquarium.predictFish(d).species.id);
    assert.strictEqual(both.plant.id, Aquarium.computeAquarium({ [d]: { floss: true } }, d).days[d].plant.id);
  }
});

test('前の抽選の日は、これまでの すいそうの さかなが そのまま（固定値）', () => {
  const data = days('2026-12-01', 6, i => ({ brush: true, floss: i % 2 === 0 }));
  const ids = Aquarium.computeAquarium(data, '2026-12-25').currentMonth.creatures.map(c => c.id);
  assert.deepStrictEqual(ids, ['ram', 'apisto', 'platy', 'cory', 'bristlenose', 'ram']);
});

test('おなじ種類が来るほど そだつ', () => {
  assert.deepStrictEqual([1, 2, 3, 6, 11, 12, 99].map(n => Aquarium.stageOf(n).level), [1, 1, 2, 3, 3, 4, 4]);
  assert.strictEqual(Aquarium.stageOf(12).remaining, 0);
});

test('たからばこ：さいしょは プレゼント、4マス、そのあと 10マスごと', () => {
  const at = n => Aquarium.computeTreasure(days(NEW, n, () => ({ brush: true, floss: true })), '2027-12-31');
  assert.strictEqual(Aquarium.computeTreasure({}, NEW).available, 0);
  assert.strictEqual(Aquarium.computeTreasure({ '2026-10-01': { brush: true } }, NEW).available, 1);
  assert.deepStrictEqual([1, 2, 6, 7].map(n => at(n).available), [1, 2, 2, 3]);
  assert.deepStrictEqual([at(1).progress, at(1).goal, at(3).progress, at(3).goal], [2, 4, 2, 10]);
});

test('たからものは えらんだ分だけ へり、おなじものは 2どと出ない', () => {
  const data = days(NEW, 200, () => ({ brush: true, floss: true }));
  const got = [];
  for (;;) {
    const t = Aquarium.computeTreasure(data, '2027-12-31');
    if (!t.available) { assert.ok(t.finished); break; }
    assert.ok(t.choices.every(c => !got.includes(c.id)));
    got.push(t.choices[0].id);
    data[NEW].picks = got.slice();
  }
  assert.strictEqual(got.length, 16);
});

test('たからものの絵が ぜんぶ ある', () => {
  const { TREASURES, drawOrnament } = require('../treasures.js');
  TREASURES.filter(t => t.type === 'ornament').forEach(t => assert.ok(drawOrnament(t.id).length > 150, t.id));
});

test('うみが ひらく日より前は 淡水だけ、ひらく日は かならず うみ', () => {
  const SEA = Aquarium.SEA_FROM;
  const both = () => ({ brush: true, floss: true });
  const before = Aquarium.computeAquarium(days(Aquarium.addDays(SEA, -60), 60, both), SEA);
  const all = Object.values(before.months).flatMap(m => m.creatures.concat(m.decos));
  assert.ok(all.every(c => c.water === 'fresh'));
  const first = Aquarium.computeAquarium({ [SEA]: both() }, SEA);
  assert.strictEqual(first.days[SEA].arrivals[0].water, 'sea');
  assert.strictEqual(first.days[SEA].plant.water, 'sea');
});

test('うみが ひらく前の日の「あしたの たまご」は 公開ずみの 影のまま（固定値）', () => {
  assert.strictEqual(Aquarium.predictFish('2026-12-26').species.id, 'molly');
});

test('1年つづけると うみの さかなは ぜんぶ来て、淡水も 来つづける', () => {
  const aq = Aquarium.computeAquarium(days(Aquarium.SEA_FROM, 365, () => ({ brush: true, floss: true })), '2027-12-31');
  const missing = Aquarium.ALL_CREATURES.filter(s => s.water === 'sea' && !aq.discovered[s.id]).map(s => s.id);
  assert.deepStrictEqual(missing, []);
  const list = Object.values(aq.months).flatMap(m => m.creatures);
  const sea = list.filter(c => c.water === 'sea').length / list.length;
  assert.ok(sea > 0.45 && sea < 0.7, String(sea));
});
