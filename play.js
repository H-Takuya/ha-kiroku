// あそびの部分：たまごを わる画面、えさやり、たからばこ、もようがえ、効果音。
// 記録そのものは main.js、だれが来るかの計算は aquarium.js。ここは見せ方だけを うけもつ。
(function (root) {
  'use strict';

  const PREFS_KEY = 'hamigakiAsobi'; // もようがえ・音の設定。消えても 記録と たからものは のこる
  const MAX_ORNAMENTS = 3;
  const EGG_TAPS = 3;
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function loadPrefs() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(PREFS_KEY)); } catch (e) { /* こわれていたら 初期値 */ }
    const layout = v => ({ shown: Array.isArray(v && v.shown) ? v.shown : [], scene: (v && v.scene) || '' });
    return { ...layout(p), sea: layout(p && p.sea), mute: !!(p && p.mute) };
  }
  // もようがえは すいそうごと（淡水は いちばん上、海水は sea の中）
  const layoutOf = (p, water) => (water === 'sea' ? p.sea : p);
  function savePrefs(p) { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); }

  // ---- 効果音（音源ファイルなし） ----
  let audio = null;
  const TUNES = {
    tap: [[520, 0, 0.07]],
    eat: [[700, 0, 0.05], [900, 0.06, 0.06]],
    hatch: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.3]],
    special: [[523, 0, 0.12], [784, 0.1, 0.12], [1047, 0.2, 0.12], [1319, 0.3, 0.14], [1568, 0.42, 0.4]],
  };
  function play(name) {
    if (loadPrefs().mute) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      TUNES[name].forEach(([freq, at, len]) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const t = audio.currentTime + at;
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + len);
        osc.connect(gain).connect(audio.destination);
        osc.start(t);
        osc.stop(t + len);
      });
    } catch (e) { /* 音が出せなくても あそべる */ }
  }

  // ---- たまご ----
  const EGG_COLORS = {
    common: ['#dff4ff', '#8fd0ee'], rare: ['#efe0ff', '#b48be8'], superRare: ['#fff1b8', '#f2b52e'], milestone: ['#ffd9e8', '#ff7aa8'],
  };
  const EGG_HINT = { common: '', rare: 'めずらしい たまごだ！', superRare: 'とっても めずらしい たまごだ！！', milestone: 'とくべつな たまごだ！！' };
  function eggSvg(tier, cracks) {
    const [light, dark] = EGG_COLORS[tier] || EGG_COLORS.common;
    const crack = ['', 'M30,52l9,-8 8,9 9,-10', 'M14,54l12,-8 9,9 12,-11 10,10 12,-9 16,8'][cracks] || '';
    return `<svg viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
      + `<path d="M50,6C74,6 92,44 92,72C92,98 74,114 50,114S8,98 8,72C8,44 26,6 50,6Z" fill="${light}" stroke="${dark}" stroke-width="4"/>`
      + `<g fill="${dark}" opacity="0.65"><circle cx="32" cy="80" r="9"/><circle cx="64" cy="92" r="6"/><circle cx="68" cy="62" r="10"/><circle cx="44" cy="34" r="6"/></g>`
      + `<path d="M24,58q4,-24 16,-34" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity="0.8"/>`
      + (crack ? `<path d="${crack}" stroke="#5a4a5a" stroke-width="3.5" fill="none" stroke-linejoin="round"/>` : '') + '</svg>';
  }

  // ---- 全画面の だしもの ----
  const stage = () => document.getElementById('stage');
  let returnFocus = null;
  function openStage() {
    if (!stage().classList.contains('open')) returnFocus = document.activeElement;
    stage().classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeStage() {
    stage().classList.remove('open');
    stage().innerHTML = '';
    document.body.style.overflow = '';
    if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
  }
  function button(text, onClick, className) {
    const b = el('button', className || 'stage-btn', text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  function panel() {
    const box = el('div', 'stage-box');
    stage().replaceChildren(box);
    return box;
  }

  function sparkle(box, tier) {
    if (reducedMotion()) return;
    const marks = tier === 'common' ? ['🫧', '✨'] : ['⭐', '✨', '🎉'];
    for (let i = 0; i < 14; i++) {
      const s = el('span', 'spark', marks[i % marks.length]);
      const angle = (i / 14) * Math.PI * 2;
      s.style.setProperty('--dx', `${Math.cos(angle) * 150}px`);
      s.style.setProperty('--dy', `${Math.sin(angle) * 150}px`);
      box.appendChild(s);
    }
  }

  function growthText(c) {
    if (c.isNew) return '🆕 はじめて きたよ！';
    if (c.grew) return `⤴️ 「${c.stage.name}」に そだった！`;
    return c.stage.remaining ? `あと ${c.stage.remaining}かい くると もっと そだつよ` : '👑 いちばん おおきい「ぬし」だよ！';
  }

  function showEgg(creature, done) {
    const box = panel();
    const title = el('p', 'stage-title', creature.slot === 'bonus' ? '🎁 おまけの たまご！' : creature.slot === 'milestone' ? '🎉 れんぞく ごほうび！' : creature.water === 'sea' ? '🌊 うみの たまごが とどいたよ！' : 'たまごが とどいたよ！');
    const egg = button('', null, 'stage-egg');
    egg.setAttribute('aria-label', 'たまごを わる');
    egg.innerHTML = eggSvg(creature.tier, 0);
    const hint = el('p', 'stage-hint', `${EGG_HINT[creature.tier]} ${EGG_TAPS}かい タッチして わってね`.trim());
    box.append(title, egg, hint);
    egg.focus({ preventScroll: true });
    let taps = 0;
    egg.addEventListener('click', () => {
      taps++;
      if (taps < EGG_TAPS) {
        play('tap');
        egg.innerHTML = eggSvg(creature.tier, taps);
        egg.classList.remove('shake');
        void egg.offsetWidth; // アニメーションを さいしょから
        egg.classList.add('shake');
        hint.textContent = `あと ${EGG_TAPS - taps}かい！`;
        return;
      }
      play(creature.tier === 'common' && !creature.shiny ? 'hatch' : 'special');
      const sp = Aquarium.byId[creature.id];
      const box2 = panel();
      const art = el('div', 'stage-fish' + (creature.shiny ? ' shiny' : ''));
      art.innerHTML = fishSvg(creature.id);
      box2.append(
        el('p', 'stage-title', creature.shiny ? '✨ きんぴかだ！！ ✨' : { common: 'やったね！', rare: 'めずらしい！', superRare: 'とっても めずらしい！！', milestone: 'とくべつな おきゃくさん！！' }[creature.tier]),
        art, el('p', 'stage-name', creature.name), el('p', 'stage-grow', growthText(creature)), el('p', 'stage-hint', sp.note));
      sparkle(box2, creature.shiny ? 'superRare' : creature.tier);
      const next = button('つぎへ ▶', done);
      box2.appendChild(next);
      next.focus({ preventScroll: true });
    });
  }

  function eggTeaser(date) {
    const p = Aquarium.predictFish(date);
    const wrap = el('div', 'teaser-art');
    wrap.innerHTML = eggSvg(p ? p.tier : 'common', 0);
    if (p) {
      const shadow = el('span', 'teaser-shadow');
      shadow.innerHTML = fishSvg(p.species.id);
      wrap.appendChild(shadow);
    }
    return { wrap, hint: p ? (p.water === 'sea' ? '🌊 うみの たまご！ ' : '') + { common: 'だれの かげかな？', rare: 'めずらしい たまごだ！', superRare: 'きんいろの たまごだ！！' }[p.tier] : 'なにが でるかな？' };
  }

  // 記録したあとの ながれ：たまご（0こ以上）→ まとめ
  function celebrate({ creatures, plant, isToday, brushed, treasure }) {
    openStage();
    const queue = creatures.slice();
    const next = () => {
      if (queue.length) { showEgg(queue.shift(), next); return; }
      const box = panel();
      box.appendChild(el('p', 'stage-title', 'よく できました！'));
      if (plant) {
        const art = el('div', 'stage-plant');
        art.innerHTML = plantSvg(plant.id);
        box.append(art, el('p', null, Aquarium.plantText(plant)));
        if (isToday) box.appendChild(el('p', null, '🍤 すいそうを タッチすると えさを あげられるよ！'));
      }
      if (isToday && brushed) {
        const t = eggTeaser(Aquarium.addDays(todayStr(0), 1));
        const area = el('div', 'stage-tomorrow');
        area.append(el('p', null, 'あしたの たまご'), t.wrap, el('p', 'stage-hint', t.hint));
        box.appendChild(area);
      }
      if (treasure.available) {
        const chest = button('🎁 たからばこを あける', () => showChest(treasure));
        box.append(chest, button('とじる', closeStage, 'stage-btn sub'));
        chest.focus({ preventScroll: true });
      } else {
        const close = button('すいそうを みる', () => {
          closeStage();
          document.getElementById('aquarium').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
        });
        box.appendChild(close);
        close.focus({ preventScroll: true });
      }
    };
    next();
  }

  // ---- たからばこ ----
  function treasureArt(t) {
    const art = el('span', 'treasure-art');
    if (t.type === 'scene') art.classList.add('scene-chip', `scene-${t.id}`);
    else art.innerHTML = Treasures.drawOrnament(t.id);
    return art;
  }
  function showChest(treasure) {
    openStage();
    const box = panel();
    box.append(el('p', 'stage-title', '🎁 すきな ものを 1つ えらんでね'));
    const row = el('div', 'chest-row');
    treasure.choices.forEach(t => {
      const b = button('', () => {
        const data = loadData();
        const today = todayStr(0);
        if (!Aquarium.computeTreasure(data, today).available) { closeStage(); render(); return; }
        const day = data[today] || (data[today] = {});
        day.picks = (day.picks || []).concat(t.id);
        saveData(data);
        placeTreasure(t, true);
        play('special');
        render();
        const done = panel();
        done.append(el('p', 'stage-title', `${t.name}を もらったよ！`), treasureArt(t),
          el('p', 'stage-hint', 'すいそうに かざったよ。「もようがえ」で かえられるよ'));
        sparkle(done, 'rare');
        const close = button('すいそうを みる', () => {
          closeStage();
          document.getElementById('aquarium').scrollIntoView();
        });
        done.appendChild(close);
        close.focus({ preventScroll: true });
      }, 'chest-item');
      b.append(treasureArt(t), el('span', null, t.name));
      row.appendChild(b);
    });
    box.append(row, button('あとで えらぶ', closeStage, 'stage-btn sub'));
  }

  function placeTreasure(t, on) {
    const p = loadPrefs();
    const lay = layoutOf(p, tankWater);
    if (t.type === 'scene') lay.scene = on ? t.id : '';
    else {
      lay.shown = lay.shown.filter(id => id !== t.id);
      if (on) lay.shown = lay.shown.concat(t.id).slice(-MAX_ORNAMENTS);
    }
    savePrefs(p);
  }

  // ---- 画面の部品 ----
  function renderPlay(data, aq, today) {
    const treasure = Aquarium.computeTreasure(data, today);
    const prefs = loadPrefs();
    const layout = layoutOf(prefs, tankWater);
    const brushed = !!(data[today] && data[today].brush);

    const t = eggTeaser(brushed ? Aquarium.addDays(today, 1) : today);
    const text = el('div', 'teaser-text');
    text.append(el('strong', null, brushed ? 'あしたの たまご' : 'きょうの たまご'), el('span', null, t.hint),
      el('span', 'teaser-sub', brushed ? 'また あした はみがきすると われるよ' : 'はみがきすると われるよ！'));
    const teaser = document.getElementById('eggTeaser');
    teaser.replaceChildren(t.wrap, text);
    teaser.classList.toggle('ready', !brushed);

    const map = document.getElementById('treasureMap');
    map.replaceChildren();
    if (treasure.available) {
      map.appendChild(button(`🎁 たからばこを あける${treasure.available > 1 ? `（${treasure.available}こ）` : ''}`, () => showChest(treasure), 'stage-btn chest-btn'));
    } else if (treasure.finished) {
      map.appendChild(el('p', null, '🏆 たからものを ぜんぶ あつめたよ！'));
    } else {
      map.appendChild(el('p', null, `🗺️ たからばこまで あと ${treasure.goal - treasure.progress}マス`));
      const dots = el('div', 'map-dots');
      for (let i = 0; i < treasure.goal; i++) dots.appendChild(el('span', i < treasure.progress ? 'on' : '', i < treasure.progress ? '🐾' : ''));
      dots.appendChild(el('span', 'goal', '🎁'));
      map.append(dots, el('p', 'teaser-sub', 'はみがきで 1マス、フロスで 1マス すすむよ'));
    }

    const makeover = document.getElementById('makeover');
    makeover.style.display = treasure.owned.length ? '' : 'none';
    const list = document.getElementById('makeoverList');
    list.replaceChildren(...treasure.owned.map(id => {
      const item = Treasures.TREASURES.find(x => x.id === id);
      const on = item.type === 'scene' ? layout.scene === id : layout.shown.includes(id);
      const b = button('', () => { placeTreasure(item, !on); play('tap'); render(); }, 'chest-item' + (on ? ' on' : ''));
      b.setAttribute('aria-pressed', on);
      b.append(treasureArt(item), el('span', null, item.name));
      return b;
    }));

    const sound = document.getElementById('soundToggle');
    sound.textContent = prefs.mute ? '🔇' : '🔊';
    sound.setAttribute('aria-label', prefs.mute ? 'おとを だす' : 'おとを けす');
    document.getElementById('tank').classList.toggle('can-feed', !!(data[today] && data[today].floss));
  }

  // すいそうの中に いれる けしきと おきものの HTML
  function decorHtml(owned, water) {
    const prefs = layoutOf(loadPrefs(), water);
    const scene = owned.includes(prefs.scene) ? `<div class="scene scene-${prefs.scene}"></div>` : '';
    const spots = [20, 52, 82];
    return scene + prefs.shown.filter(id => owned.includes(id)).slice(0, MAX_ORNAMENTS).map((id, i) => {
      const t = Treasures.TREASURES.find(x => x.id === id);
      return `<span class="ornament" style="left:${spots[i]}%;width:${t.size}em">${Treasures.drawOrnament(id)}</span>`;
    }).join('');
  }

  function floatMark(tank, x, y, mark) {
    const m = el('span', 'float-mark', mark);
    m.style.left = `${x}%`;
    m.style.top = `${y}%`;
    tank.appendChild(m);
    setTimeout(() => m.remove(), 1200);
  }

  // さかなを タッチ：びっくりして くるっと まわる
  function poke(tank, node) {
    play('tap');
    node.classList.remove('poked');
    void node.offsetWidth;
    node.classList.add('poked');
    floatMark(tank, parseFloat(node.style.left), parseFloat(node.style.top) - 8, '💕');
  }

  // えさを おとすと ちかくの さかなが 4ひき あつまる
  function feed(tank, clientX, clientY) {
    const box = tank.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * 100;
    const y = Math.min(82, Math.max(10, ((clientY - box.top) / box.height) * 100));
    const food = el('span', 'food', '🍤');
    food.style.left = `${x}%`;
    food.style.top = `${y}%`;
    tank.appendChild(food);
    play('tap');
    const near = [...tank.querySelectorAll('.creature:not(.busy)')]
      .map(node => ({ node, left: parseFloat(node.style.left), top: parseFloat(node.style.top) }))
      .sort((a, b) => Math.hypot(a.left - x, a.top - y) - Math.hypot(b.left - x, b.top - y))
      .slice(0, 4);
    near.forEach(({ node, left, top }, i) => {
      node.classList.add('busy', 'chasing');
      node.classList.toggle('face-right', left < x);
      node.style.left = `${x + (left < x ? -7 : 7)}%`;
      node.style.top = `${y + (i - 1.5) * 5}%`;
      setTimeout(() => {
        node.classList.toggle('face-right', left > x);
        node.style.left = `${left}%`;
        node.style.top = `${top}%`;
      }, 1700);
      setTimeout(() => node.classList.remove('busy', 'chasing', 'face-right'), 2800);
    });
    setTimeout(() => {
      food.remove();
      if (near.length && tank.isConnected) { play('eat'); floatMark(tank, x, y - 8, '💕'); }
    }, 1200);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const tank = document.getElementById('tank');
    tank.addEventListener('click', e => {
      const node = e.target.closest('.creature');
      if (node) { poke(tank, node); return; }
      if (tank.classList.contains('can-feed')) feed(tank, e.clientX, e.clientY);
      else document.getElementById('tankCaption').textContent = '🍤 きょう フロスを すると えさを あげられるよ';
    });
    document.getElementById('soundToggle').addEventListener('click', () => {
      const p = loadPrefs();
      p.mute = !p.mute;
      savePrefs(p);
      play('tap');
      render();
    });
  });

  root.Play = { celebrate, renderPlay, decorHtml };
})(this);
