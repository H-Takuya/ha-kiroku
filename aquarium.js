// すいぞくかん：はみがきで 淡水の さかなが、フロスで 水草が、月ごとの すいそうに ふえていく。
// 状態は保存せず、記録データ（日付 → { brush, floss }）から毎回計算する。
// そのため CSV の書き出し・取り込みだけで すいそうも元にもどる。
// 乱数は日付から決まるので、同じ記録なら何度計算しても同じ いきものが来る（引き直し不可）。
// 画面に出る文は、小学校低学年が読めるよう ひらがな・カタカナだけにする。
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const { SPECIES: FRESH_SPECIES, PLANTS } = isNode ? require('./species.js') : root.Species;
  const { SEA_FROM, SEA_SPECIES, CORALS } = isNode ? require('./species-sea.js') : root.SeaSpecies;
  const SPECIES = FRESH_SPECIES.concat(SEA_SPECIES);
  const waterOfSpecies = sp => sp.water || 'fresh'; // 'fresh'（かわ・みずうみ）か 'sea'（うみ）
  const { TREASURES } = typeof module !== 'undefined' && module.exports ? require('./treasures.js') : root.Treasures;
  const byId = Object.fromEntries(SPECIES.map(sp => [sp.id, sp]));

  // はみがきした日に来る さかな。レア度ごとに出やすさが違う
  const FISH = {
    common: SPECIES.filter(sp => sp.tier === 'common'),
    rare: SPECIES.filter(sp => sp.tier === 'rare'),
    superRare: SPECIES.filter(sp => sp.tier === 'superRare'),
  };
  const RARITY_LABEL = { common: '', rare: 'めずらしい ', superRare: '‼️ とっても めずらしい ' };
  // 両方できた日は めずらしい さかなが 出やすい
  const WEIGHTS_COMPLETE = { common: 50, rare: 35, superRare: 15 };
  const WEIGHTS_BRUSH_ONLY = { common: 65, rare: 28, superRare: 7 };

  // 両方の れんぞく日数が とどくと 来る、とくべつな おきゃくさん（7・14・21・30・60・100日）
  const MILESTONES = SPECIES.filter(sp => sp.tier === 'milestone').sort((x, y) => x.streak - y.streak);

  const ALL_CREATURES = SPECIES;

  // この日からの記録は 新しい抽選を使う。それより前の日は 前の抽選のままなので、これまでの すいそうは変わらない。
  // 新しい抽選では さかな・水草・いちの乱数を 分けてあり、はみがきと フロスの どちらを先に記録しても 同じ さかなが来る。
  const NEW_RULES_FROM = '2026-12-26';
  const WEIGHTS_BONUS = { common: 30, rare: 45, superRare: 25 }; // 両方できた日の おまけの たまご
  const BONUS_RATE = 0.4;
  const SEA_RATE = 0.6; // うみが ひらいてからは、この わりあいで うみの たまごが来る
  const SHINY_RATE = 1 / 15;

  // おなじ種類が また来ると そだつ（count: これまでに来た数）
  const STAGES = [
    { count: 1, name: 'あかちゃん', scale: 0.8 },
    { count: 3, name: 'こども', scale: 0.95 },
    { count: 6, name: 'おとな', scale: 1.1 },
    { count: 12, name: 'ぬし', scale: 1.3 },
  ];
  function stageOf(count) {
    let i = 0;
    while (i + 1 < STAGES.length && STAGES[i + 1].count <= count) i++;
    const next = STAGES[i + 1];
    return { level: i + 1, name: STAGES[i].name, scale: STAGES[i].scale, remaining: next ? next.count - count : 0 };
  }

  // たからの ちず：はみがき・フロス 1回ずつで 1マス。さいしょの1こは プレゼント、つぎは 4マス、そのあとは 10マスごと
  const FIRST_CHEST_STEPS = 4;
  const CHEST_STEPS = 10;
  function computeTreasure(data, today) {
    const dates = Object.keys(data).filter(d => d <= today && data[d]).sort();
    let steps = 0;
    const owned = [];
    dates.forEach(d => {
      if (d >= NEW_RULES_FROM) steps += (data[d].brush ? 1 : 0) + (data[d].floss ? 1 : 0);
      (data[d].picks || []).forEach(id => {
        if (!owned.includes(id) && TREASURES.some(t => t.id === id)) owned.push(id);
      });
    });
    const past = steps - FIRST_CHEST_STEPS;
    const earned = dates.some(d => isRecordDay(data[d])) ? 1 + (past >= 0 ? 1 + Math.floor(past / CHEST_STEPS) : 0) : 0;
    const rest = TREASURES.filter(t => !owned.includes(t.id));
    // 3つの こうほ。もっている数で決まるので ひらきなおしても 変わらない
    const rand = seededRandom(`chest:${owned.length}`);
    const pool = rest.slice();
    const choices = [];
    while (choices.length < 3 && pool.length) {
      const t = pool.splice(Math.floor(rand() * pool.length), 1)[0];
      // おきものが のこっている あいだは、けしきは 1つまで
      if (t.type === 'scene' && choices.some(c => c.type === 'scene') && pool.some(p => p.type !== 'scene')) continue;
      choices.push(t);
    }
    return {
      owned,
      choices,
      available: Math.min(rest.length, Math.max(0, earned - owned.length)),
      progress: past >= 0 ? past % CHEST_STEPS : steps,
      goal: past >= 0 ? CHEST_STEPS : FIRST_CHEST_STEPS,
      finished: rest.length === 0,
    };
  }

  // 日付文字列をシードにした乱数（FNV-1a でハッシュ → mulberry32）
  function seededRandom(seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let a = h >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function parseDate(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDays(dateStr, days) {
    const d = parseDate(dateStr);
    d.setDate(d.getDate() + days);
    return formatDate(d);
  }

  function daysInMonth(monthKey) {
    const [y, m] = monthKey.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  }

  // その日の たまごと フロスが どちらの すいそうに はいるか。うみが ひらく日は かならず うみ
  function waterOf(date) {
    if (date < SEA_FROM) return 'fresh';
    return date === SEA_FROM || seededRandom(`${date}:water`)() < SEA_RATE ? 'sea' : 'fresh';
  }

  function pickFish(weights, rand, date, water = 'fresh') {
    const tiers = Object.keys(weights);
    const total = tiers.reduce((n, t) => n + weights[t], 0);
    let r = rand() * total;
    let tier = tiers[tiers.length - 1];
    for (const t of tiers) {
      r -= weights[t];
      if (r < 0) { tier = t; break; }
    }
    // since（追加日）のある種類は その日より前の抽選に入れない。種類を足しても これまでの すいそうが変わらないように
    const list = FISH[tier].filter(sp => waterOfSpecies(sp) === water && (!sp.since || sp.since <= date));
    return { tier, species: list[Math.floor(rand() * list.length)] };
  }

  // すいそうの中の いち（%）。およぐ場所（上・中・底）で たかさを きめる。日付から決まるので ひらくたびに同じ場所
  const ZONE_Y = { top: [10, 24], mid: [26, 60], bottom: [76, 84] };
  function placement(rand, sp) {
    const [y0, y1] = ZONE_Y[sp.zone] || ZONE_Y.mid;
    const crawler = sp.kind === 'snail';
    const bottom = sp.zone === 'bottom';
    return {
      x: 14 + rand() * 72,
      y: y0 + rand() * (y1 - y0),
      swim: crawler ? 26 + rand() * 12 : bottom ? 10 + rand() * 8 : 6 + rand() * 8 + sp.size * 1.5, // 秒
      delay: -rand() * 10,
      range: crawler ? 3 + rand() * 3 : bottom ? 4 + rand() * 8 : 12 + rand() * 24, // px
    };
  }

  // その日の たまごから出る さかな（新しい抽選の日だけ わかる）。「あしたの たまご」の かげに使う
  function predictFish(date) {
    if (date < NEW_RULES_FROM) return null;
    const water = waterOf(date);
    return { water, ...pickFish(WEIGHTS_BRUSH_ONLY, seededRandom(`${date}:fish`), date, water) };
  }

  function plantText(plant) {
    return plant.water === 'sea' ? `🌊 ${plant.name}を うみに おいたよ！` : `🌿 ${plant.name}を うえたよ！`;
  }

  function isRecordDay(day) {
    return !!day && (!!day.brush || !!day.floss);
  }

  function computeAquarium(data, today) {
    const dates = Object.keys(data)
      .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today && isRecordDay(data[d]))
      .sort();

    const state = {
      months: {}, // 'YYYY-MM' → { key, creatures: [...], decos: [...], brushDays }
      counts: {}, // いきものの id → これまでに来た数
      shiny: {}, // きんぴかが来た いきものの id
      discovered: {}, // いきものの id → 最初に来た日
      totalCreatures: 0,
      totalDecos: 0,
      completeStreak: 0,
      days: {}, // 日付 → { lines: [...], arrivals: [...] }
    };

    let prevDate = null;
    dates.forEach(date => {
      const day = data[date];
      const rand = seededRandom(date);
      const newRules = date >= NEW_RULES_FROM;
      const complete = !!day.brush && !!day.floss;
      const consecutive = prevDate !== null && prevDate === addDays(date, -1);
      state.completeStreak = complete ? (consecutive ? state.completeStreak + 1 : 1) : 0;

      const monthKey = date.slice(0, 7);
      if (!state.months[monthKey]) state.months[monthKey] = { key: monthKey, creatures: [], decos: [], brushDays: 0 };
      const month = state.months[monthKey];
      const lines = [];
      const arrivals = [];
      let plantedToday = null;

      const addCreature = (species, extra) => {
        const isNew = !state.discovered[species.id];
        if (isNew) state.discovered[species.id] = date;
        const before = state.counts[species.id] || 0;
        state.counts[species.id] = before + 1;
        const shiny = seededRandom(`${date}:${extra.slot}:shiny`)() < SHINY_RATE;
        if (shiny) state.shiny[species.id] = true;
        const place = placement(newRules ? seededRandom(`${date}:${extra.slot}:place`) : rand, species);
        const stage = stageOf(before + 1);
        const creature = {
          id: species.id, name: species.name, water: waterOfSpecies(species), tier: extra.tier, slot: extra.slot, date, place, shiny, isNew,
          stage, grew: before > 0 && stage.level > stageOf(before).level,
        };
        month.creatures.push(creature);
        arrivals.push(creature);
        state.totalCreatures++;
        lines.push(extra.text(isNew ? ' 🆕 はじめて！' : ''));
        if (shiny) lines.push(`✨ きんぴかの ${species.name}だ！`);
        if (creature.grew) lines.push(`⤴️ ${species.name}が「${stage.name}」に そだったよ！`);
      };

      if (day.brush) {
        month.brushDays++;
        const { tier, species } = newRules
          ? predictFish(date)
          : pickFish(complete ? WEIGHTS_COMPLETE : WEIGHTS_BRUSH_ONLY, rand, date);
        addCreature(species, { tier, slot: 'brush', text: mark => `${RARITY_LABEL[tier]}${species.name}が すいそうに きたよ！${mark}` });
      }
      if (newRules && complete) {
        const bonusRand = seededRandom(`${date}:bonus`);
        if (bonusRand() < BONUS_RATE) {
          const { tier, species } = pickFish(WEIGHTS_BONUS, bonusRand, date,
            // おまけは もう片方の すいそうへ。両方が すこしずつ にぎやかになる
            date >= SEA_FROM && waterOf(date) === 'fresh' ? 'sea' : 'fresh');
          addCreature(species, { tier, slot: 'bonus', text: mark => `🎁 りょうほう できた おまけ！ ${species.name}も きたよ！${mark}` });
        }
      }
      if (day.floss) {
        const plantRand = newRules ? seededRandom(`${date}:plant`) : rand;
        const water = waterOf(date);
        const list = water === 'sea' ? CORALS : PLANTS;
        const plant = list[Math.floor(plantRand() * list.length)];
        plantedToday = plant;
        month.decos.push({ id: plant.id, name: plant.name, size: plant.size, water, date, x: 4 + plantRand() * 92 });
        state.totalDecos++;
        lines.push(plantText(plant));
      }
      const milestone = complete && MILESTONES.find(m => m.streak === state.completeStreak && (!m.since || m.since <= date));
      if (milestone) {
        addCreature(milestone, { tier: 'milestone', slot: 'milestone', text: mark => `🎉 ${milestone.streak}にち れんぞく！ とくべつな おきゃくさん ${milestone.name}が きたよ！${mark}` });
      }

      state.days[date] = { lines, arrivals, plant: plantedToday };
      prevDate = date;
    });

    // 最後の記録が おとといより前なら れんぞくは とぎれている
    if (prevDate === null || prevDate < addDays(today, -1)) state.completeStreak = 0;

    // 月ごとの まとめ。おわった月で 毎日みがけたら 👑
    const currentMonth = today.slice(0, 7);
    Object.values(state.months).forEach(m => {
      m.finished = m.key < currentMonth;
      m.perfect = m.finished && m.brushDays === daysInMonth(m.key);
    });
    if (!state.months[currentMonth]) {
      state.months[currentMonth] = { key: currentMonth, creatures: [], decos: [], brushDays: 0, finished: false, perfect: false };
    }
    state.currentMonth = state.months[currentMonth];
    state.pastMonths = Object.values(state.months).filter(m => m.finished).sort((a, b) => (a.key < b.key ? 1 : -1));
    state.discoveredCount = Object.keys(state.discovered).length;
    state.discoverableTotal = ALL_CREATURES.length;
    const nextMilestone = MILESTONES.find(m => m.streak > state.completeStreak);
    state.nextMilestone = nextMilestone ? { id: nextMilestone.id, streak: nextMilestone.streak, remaining: nextMilestone.streak - state.completeStreak } : null;
    return state;
  }

  const Aquarium = { FISH, PLANTS, MILESTONES, ALL_CREATURES, byId, NEW_RULES_FROM, SEA_FROM, CORALS, waterOf, waterOfSpecies, plantText, STAGES, stageOf, seededRandom, addDays, predictFish, computeTreasure, computeAquarium };

  if (typeof module !== 'undefined' && module.exports) module.exports = Aquarium;
  else root.Aquarium = Aquarium;
})(this);
