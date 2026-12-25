// 歯磨き記録アプリ（localStorageのみで完結）
const STORAGE_KEY = 'hamigakiLog';
const SLOTS = [
  { key: 'brush', label: '歯磨き', emoji: '🪥' },
  { key: 'floss', label: 'フロス', emoji: '🧵' },
];
const HISTORY_DAYS = 14;
const MEMO_MAX_LENGTH = 30;

let selectedDate = null; // 表示中の日付（YYYY-MM-DD）。日を跨いでも表示中の日に記録される
let renderedToday = null;

function todayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function loadData() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function hasAnyRecord(day) {
  return !!day && (SLOTS.some(s => day[s.key]) || !!day.memo);
}

// 今日 or 昨日から遡って、指定した項目(brush/floss)を記録した日が連続している日数
function computeStreak(data, key) {
  let streak = 0;
  const doneOn = offset => !!(data[todayStr(offset)] && data[todayStr(offset)][key]);
  let offset = doneOn(0) ? 0 : -1;
  if (offset === -1 && !doneOn(-1)) return 0;
  while (doneOn(offset)) {
    streak++;
    offset--;
  }
  return streak;
}

function formatDateLabel(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dow = '日月火水木金土'[new Date(y, m - 1, d).getDay()]; // UTC解釈を避けるためローカル日付で生成
  return `${m}/${d}(${dow})`;
}

function render() {
  const data = loadData();
  const today = todayStr(0);
  renderedToday = today;
  const isToday = selectedDate === today;
  const selectedData = data[selectedDate] || {};

  const dateLabel = document.getElementById('dateLabel');
  dateLabel.textContent = isToday ? `きょう ${formatDateLabel(selectedDate)}` : formatDateLabel(selectedDate);
  dateLabel.classList.toggle('is-today', isToday);
  document.getElementById('nextDay').disabled = selectedDate >= today;
  document.getElementById('todayLink').style.visibility = isToday ? 'hidden' : 'visible';

  // フロスは2日に1回ペースでOKなので、今日・昨日・一昨日すべてやっていない時だけ警告
  // （記録が1件もない初回起動時は出さない）
  const warningEl = document.getElementById('warning');
  const flossedOn = offset => !!(data[todayStr(offset)] && data[todayStr(offset)].floss);
  const hasPastRecord = Object.keys(data).some(d => d < today && hasAnyRecord(data[d]));
  if (isToday && hasPastRecord && !flossedOn(0) && !flossedOn(-1) && !flossedOn(-2)) {
    warningEl.textContent = '🥺 きのうも おとといも フロスを してないよ… きょうは やってみよう！';
    warningEl.style.display = 'block';
  } else {
    warningEl.style.display = 'none';
  }

  const brushStreak = computeStreak(data, 'brush');
  const flossStreak = computeStreak(data, 'floss');
  document.getElementById('streakBrush').textContent = brushStreak > 0 ? `🪥 ${brushStreak}にち れんぞく` : '🪥 まずは 1かい！';
  document.getElementById('streakFloss').textContent = flossStreak > 0 ? `🧵 ${flossStreak}にち れんぞく` : '🧵 まずは 1かい！';

  document.querySelectorAll('.slot-btn').forEach(btn => {
    const slot = btn.dataset.slot;
    const done = !!selectedData[slot];
    btn.classList.toggle('done', done);
    btn.querySelector('.slot-status').textContent = done ? '✔ できた！' : '◯ まだ';
  });

  const allDone = SLOTS.every(s => selectedData[s.key]);
  document.getElementById('complete').textContent = allDone ? '🎉 コンプリート！' : '';

  const memoInput = document.getElementById('memoInput');
  memoInput.value = selectedData.memo || '';
  document.getElementById('memoCount').textContent = `${memoInput.value.length}/${MEMO_MAX_LENGTH}`;

  const historyEl = document.getElementById('history');
  historyEl.innerHTML = '';
  let rendered = 0;
  for (let i = 0; i < HISTORY_DAYS; i++) {
    const dateStr = todayStr(-i);
    const day = data[dateStr];
    if (dateStr !== today && !hasAnyRecord(day)) continue; // 記録がない日は履歴から省略（今日は常に表示）
    const li = document.createElement('li');
    const dateSpan = document.createElement('span');
    dateSpan.className = 'date' + (dateStr === today ? ' today' : '');
    dateSpan.textContent = formatDateLabel(dateStr);
    const memoSpan = document.createElement('span');
    memoSpan.className = 'memo';
    memoSpan.textContent = (day && day.memo) || '';
    if (day && day.memo) memoSpan.title = day.memo;
    const marksSpan = document.createElement('span');
    marksSpan.className = 'marks';
    marksSpan.innerHTML = SLOTS.map(s => `<span class="${day && day[s.key] ? 'on' : ''}">${s.emoji}</span>`).join('');
    li.appendChild(dateSpan);
    li.appendChild(memoSpan);
    li.appendChild(marksSpan);
    historyEl.appendChild(li);
    rendered++;
  }
  if (rendered === 0) {
    historyEl.innerHTML = '<div id="empty">まだ きろくが ないよ</div>';
  }

  renderAquarium(data, today);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function monthLabel(monthKey) {
  return `${Number(monthKey.slice(5, 7))}がつ`;
}

function shortDateLabel(dateStr) {
  const [, m, d] = dateStr.split('-').map(Number);
  return `${m}/${d}`;
}

// SVG内の id がページ内で かさならないよう、さかなを かくたびに番号をふる（絵そのものは種類ごとに作りおき）
let svgUid = 0;
const artCache = {};
function fishSvg(id) {
  if (!artCache[id]) artCache[id] = FishArt.drawFish(Aquarium.byId[id], '__UID__');
  return artCache[id].replace(/__UID__/g, String(++svgUid));
}
function plantSvg(id) {
  if (!artCache[`plant:${id}`]) artCache[`plant:${id}`] = FishArt.drawPlant(id);
  return artCache[`plant:${id}`];
}

const ZONE_LABEL = { top: 'みずの うえの ほう', mid: 'まんなか', bottom: 'そこの ほう' };

let tankWater = null; // 表示中の すいそう（'fresh' / 'sea'）。最初は いちばん新しい いきものが いる方
const WATER_LABEL = { fresh: '🌿 かわの すいそう', sea: '🌊 うみの すいそう' };
const inWater = (month, water) => ({
  creatures: month.creatures.filter(c => c.water === water),
  decos: month.decos.filter(d => d.water === water),
});

// すいそうを 1つ えがく。mini は「これまでの すいそう」用の小さい版（うごかない・タップできない）
function renderTank(container, wholeMonth, water, mini, owned = []) {
  const month = inWater(wholeMonth, water);
  container.classList.add('tank');
  container.classList.toggle('mini', mini);
  container.classList.toggle('crowded', month.creatures.length > 24);
  let html = FishArt.drawTankBackground(String(++svgUid), water);
  if (!mini) {
    for (let i = 0; i < 6; i++) html += `<span class="bubble" style="left:${10 + i * 16}%;animation-delay:${-i * 1.3}s"></span>`;
  }
  if (!mini) html += Play.decorHtml(owned, water);
  // 水草は 大きいものを うしろに
  month.decos.slice().sort((x, y) => y.size - x.size).forEach(d => {
    html += `<span class="deco" style="left:${d.x}%;width:${d.size}em">${plantSvg(d.id)}</span>`;
  });
  month.creatures.forEach((c, i) => {
    const sp = Aquarium.byId[c.id];
    const swim = mini ? '' : `--range:${c.place.range}px;animation-duration:${c.place.swim}s;animation-delay:${c.place.delay}s`;
    html += `<span class="creature${c.shiny ? ' shiny' : ''}" data-i="${i}" style="left:${c.place.x}%;top:${c.place.y}%;width:${(sp.size * c.stage.scale).toFixed(2)}em">`
      + `<span class="swim" style="${swim}">${fishSvg(c.id)}</span></span>`;
  });
  if (!month.creatures.length && !month.decos.length && !mini) {
    const [, m, d] = Aquarium.SEA_FROM.split('-').map(Number);
    const closed = water === 'sea' && todayStr(0) < Aquarium.SEA_FROM;
    html += `<div class="tank-empty">${closed ? `${m}がつ${d}にちに うみが ひらくよ！` : 'はみがきを すると さかなが くるよ！'}</div>`;
  }
  container.innerHTML = html;
  if (!mini) {
    container.querySelectorAll('.creature').forEach(node => {
      node.addEventListener('click', () => {
        const c = month.creatures[Number(node.dataset.i)];
        document.getElementById('tankCaption').textContent = `${c.shiny ? '✨きんぴかの ' : ''}${c.name}・${c.stage.name}（${shortDateLabel(c.date)}に きたよ）`;
      });
    });
  }
}

function showSpeciesDetail(sp, firstDate, aq) {
  const stage = Aquarium.stageOf(aq.counts[sp.id]);
  const box = document.getElementById('zukanDetail');
  box.innerHTML = '';
  const art = el('div', 'detail-art' + (aq.shiny[sp.id] ? ' shiny' : ''));
  art.style.width = `${Math.min(sp.size, 3.2) * 4}em`;
  art.innerHTML = fishSvg(sp.id);
  box.appendChild(art);
  box.appendChild(el('div', 'detail-name', sp.name));
  box.appendChild(el('div', 'detail-sci', sp.sci));
  const dl = el('dl');
  [['ふるさと', sp.home], ['おおきさ', `やく ${sp.cm}センチ`], ['およぐ ところ', ZONE_LABEL[sp.zone]],
    ['きた かず', `${aq.counts[sp.id]}ひき`],
    ['そだち', stage.name + (stage.remaining ? `（あと ${stage.remaining}ひきで そだつ）` : ' 👑')],
    ['はじめて きた日', shortDateLabel(firstDate)]].forEach(([k, v]) => {
    dl.appendChild(el('dt', null, k));
    dl.appendChild(el('dd', null, v));
  });
  box.appendChild(dl);
  box.appendChild(el('p', 'detail-note', sp.note));
  box.style.display = '';
}

function renderAquarium(data, today) {
  const aq = Aquarium.computeAquarium(data, today);
  const cur = aq.currentMonth;

  if (!tankWater) tankWater = cur.creatures.length ? cur.creatures[cur.creatures.length - 1].water : 'fresh';
  const shown = inWater(cur, tankWater);
  document.querySelectorAll('.tank-tab').forEach(tab => {
    const water = tab.dataset.water;
    tab.textContent = `${WATER_LABEL[water]} ${inWater(cur, water).creatures.length}`;
    tab.setAttribute('aria-pressed', water === tankWater);
  });
  document.getElementById('tankTitle').textContent = `🐠 ${monthLabel(cur.key)}の すいそう`;
  document.getElementById('tankCount').textContent = `いきもの ${shown.creatures.length}ひき`;
  renderTank(document.getElementById('tank'), cur, tankWater, false, Aquarium.computeTreasure(data, today).owned);
  Play.renderPlay(data, aq, today);
  document.getElementById('tankCaption').textContent = shown.creatures.length ? 'さかなを タッチすると いつ きたか わかるよ' : '';

  document.getElementById('aqTotal').textContent = `これまでに きた いきもの ${aq.totalCreatures}ひき`;
  const next = aq.nextMilestone;
  document.getElementById('aqNext').textContent = next
    ? `はみがきと フロス りょうほう あと ${next.remaining}にち つづけると、とくべつな おきゃくさんが くるかも…？`
    : 'とくべつな おきゃくさんは ぜんぶ きたよ！ すごい！';

  const logEl = document.getElementById('dayLogBody');
  logEl.innerHTML = '';
  const day = aq.days[selectedDate];
  const lines = day ? day.lines
    : selectedDate === today ? ['はみがきを すると さかなが くるよ！']
    : ['この日は だれも こなかったよ。'];
  lines.forEach(text => logEl.appendChild(el('p', null, text)));

  // これまでの すいそう
  const pastEl = document.getElementById('pastTanks');
  pastEl.innerHTML = '';
  document.getElementById('pastSection').style.display = aq.pastMonths.length ? '' : 'none';
  // 月がふえると 重くなるので、ひらいているときだけ かく
  if (document.getElementById('pastSection').open) aq.pastMonths.forEach(m => {
    const card = el('div', 'past-card');
    card.appendChild(el('div', 'past-head',
      `${m.perfect ? '👑 ' : ''}${monthLabel(m.key)}（${m.key.slice(0, 4)}）　いきもの ${m.creatures.length}ひき`));
    ['fresh', 'sea'].forEach(water => {
      const part = inWater(m, water);
      if (!part.creatures.length && !part.decos.length) return;
      const tank = el('div');
      renderTank(tank, m, water, true);
      card.appendChild(tank);
    });
    pastEl.appendChild(card);
  });

  // さかな ずかん
  document.getElementById('zukanCount').textContent = `${aq.discoveredCount}/${aq.discoverableTotal}`;
  const zukanEl = document.getElementById('zukanList');
  zukanEl.innerHTML = '';
  document.getElementById('zukanDetail').style.display = 'none';
  const shinyCount = Object.keys(aq.shiny).length;
  document.getElementById('zukanShiny').textContent = shinyCount ? `✨${shinyCount}` : '';
  if (!document.getElementById('zukan').open) return;
  const groups = [
    ['よく くる さかな', Aquarium.FISH.common],
    ['めずらしい さかな', Aquarium.FISH.rare],
    ['とっても めずらしい さかな', Aquarium.FISH.superRare],
    ['とくべつな おきゃくさん（れんぞくで くる）', Aquarium.MILESTONES],
  ].map(([title, list]) => [title, list.filter(sp => Aquarium.waterOfSpecies(sp) === tankWater)]);
  const all = groups.flatMap(([, list]) => list);
  zukanEl.appendChild(el('div', 'zukan-water', `${WATER_LABEL[tankWater].replace('すいそう', 'さかな')} ${all.filter(sp => aq.discovered[sp.id]).length}/${all.length}`));
  const other = tankWater === 'sea' ? 'fresh' : 'sea';
  const swap = el('button', 'zukan-swap', `${WATER_LABEL[other].replace('すいそう', 'さかな')}を みる`);
  swap.type = 'button';
  swap.addEventListener('click', () => { tankWater = other; render(); });
  zukanEl.appendChild(swap);
  groups.forEach(([title, list]) => {
    zukanEl.appendChild(el('div', 'zukan-head', title));
    const grid = el('div', 'zukan-grid');
    list.forEach(sp => {
      const first = aq.discovered[sp.id];
      const cell = el(first ? 'button' : 'div', 'zukan-cell' + (first ? ' owned' : ''));
      const art = el('span', 'zukan-art' + (aq.shiny[sp.id] ? ' shiny' : ''));
      art.innerHTML = fishSvg(sp.id); // まだ来ていない種類は CSSで かげだけ見せる
      cell.appendChild(art);
      cell.appendChild(el('span', 'zukan-name', first ? sp.name : (sp.streak ? `${sp.streak}にち れんぞくで…` : '？？？')));
      if (first) {
        const { level } = Aquarium.stageOf(aq.counts[sp.id]);
        cell.appendChild(el('span', 'zukan-stars', '★'.repeat(level) + '☆'.repeat(Aquarium.STAGES.length - level)));
      }
      if (first) cell.addEventListener('click', () => showSpeciesDetail(sp, first, aq));
      grid.appendChild(cell);
    });
    zukanEl.appendChild(grid);
  });
}

// 記録をつけたら、その記録で あたらしく来た いきものを たまごから 出す
function toggleSlot(slot) {
  const data = loadData();
  const today = todayStr(0);
  const before = Aquarium.computeAquarium(data, today).days[selectedDate];
  if (!data[selectedDate]) data[selectedDate] = {};
  const turnedOn = !data[selectedDate][slot];
  data[selectedDate][slot] = turnedOn;
  saveData(data);
  const day = Aquarium.computeAquarium(data, today).days[selectedDate];
  // 来た いきもの（フロスなら 水草・サンゴ）が いる すいそうに きりかえる
  if (turnedOn && selectedDate.slice(0, 7) === today.slice(0, 7)) tankWater = Aquarium.waterOf(selectedDate);
  render();
  if (!turnedOn || !day) return;
  const had = new Set(before ? before.arrivals.map(c => c.slot) : []);
  Play.celebrate({
    creatures: day.arrivals.filter(c => !had.has(c.slot)),
    plant: slot === 'floss' ? day.plant : null,
    isToday: selectedDate === today,
    brushed: !!data[selectedDate].brush,
    treasure: Aquarium.computeTreasure(data, today),
  });
}

function saveMemo(text) {
  const data = loadData();
  const memo = text.slice(0, MEMO_MAX_LENGTH);
  if (!data[selectedDate]) data[selectedDate] = {};
  data[selectedDate].memo = memo;
  saveData(data);
  document.getElementById('memoCount').textContent = `${memo.length}/${MEMO_MAX_LENGTH}`;
}

function csvEscape(value) {
  const str = String(value == null ? '' : value);
  return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function exportCsv() {
  const data = loadData();
  const dates = Object.keys(data).sort();
  const rows = [['日付', 'はみがき', 'フロス', 'メモ', 'たからもの']];
  dates.forEach(dateStr => {
    const day = data[dateStr];
    const picks = day.picks || [];
    if (!hasAnyRecord(day) && !picks.length) return;
    rows.push([dateStr, day.brush ? '○' : '', day.floss ? '○' : '', day.memo || '', picks.join('+')]);
  });
  const csv = rows.map(row => row.map(csvEscape).join(',')).join('\r\n');
  const BOM = String.fromCharCode(0xFEFF);
  const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hamigaki-kiroku_${todayStr(0)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else { inQuotes = false; }
      } else {
        field += c;
      }
      continue;
    }
    if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\r') { /* ignore, \n終端でまとめて処理 */ }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// Excelで保存し直すと 2026/9/26 のような形式になるため YYYY-MM-DD に揃える
function normalizeDate(value) {
  const m = (value || '').trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!m) return null;
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

// ○ 以外に、Excel等で置き換わりがちな 〇 ◯ 1 TRUE も「できた」とみなす
function isDoneMark(value) {
  return ['○', '〇', '◯', '1', 'true'].includes((value || '').trim().toLowerCase());
}

function csvToRecords(rows) {
  const records = {};
  let skipped = 0;
  const start = rows.length && normalizeDate(rows[0][0]) ? 0 : 1;
  for (let i = start; i < rows.length; i++) {
    const row = rows[i];
    if (!row || !row.length || row.every(v => !v.trim())) continue;
    const dateStr = normalizeDate(row[0]);
    if (!dateStr) { skipped++; continue; }
    records[dateStr] = {
      brush: isDoneMark(row[1]),
      floss: isDoneMark(row[2]),
      memo: (row[3] || '').slice(0, MEMO_MAX_LENGTH),
    };
    const picks = (row[4] || '').split('+').map(v => v.trim()).filter(Boolean);
    if (picks.length) records[dateStr].picks = picks;
  }
  return { records, skipped };
}

let pendingImportRecords = null;

function openImportModal(count, skipped) {
  document.getElementById('modalSummary').textContent =
    `${count}日分の記録が見つかりました。` + (skipped ? `（読めなかった行：${skipped}行）` : '');
  document.getElementById('modalOverlay').classList.add('open');
}

function closeImportModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  pendingImportRecords = null;
  document.getElementById('importFile').value = '';
}

function applyImport(mode) {
  if (!pendingImportRecords) return;
  let data;
  if (mode === 'replace') {
    data = pendingImportRecords;
  } else {
    data = loadData();
    Object.keys(pendingImportRecords).forEach(dateStr => {
      // たからものの列がない 古いCSVで 上書きしても、もらった たからものは のこす
      const picks = [...new Set([...((data[dateStr] || {}).picks || []), ...(pendingImportRecords[dateStr].picks || [])])];
      data[dateStr] = pendingImportRecords[dateStr];
      if (picks.length) data[dateStr].picks = picks;
    });
  }
  saveData(data);
  closeImportModal();
  render();
  alert('取り込みが完了しました！');
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.slot-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleSlot(btn.dataset.slot));
  });
  document.querySelectorAll('.tank-tab').forEach(tab => {
    tab.addEventListener('click', () => { tankWater = tab.dataset.water; render(); });
  });
  document.getElementById('prevDay').addEventListener('click', () => {
    selectedDate = Aquarium.addDays(selectedDate, -1);
    render();
  });
  document.getElementById('nextDay').addEventListener('click', () => {
    if (selectedDate < todayStr(0)) {
      selectedDate = Aquarium.addDays(selectedDate, 1);
      render();
    }
  });
  document.getElementById('gotoToday').addEventListener('click', () => {
    selectedDate = todayStr(0);
    render();
  });
  ['zukan', 'pastSection'].forEach(id => document.getElementById(id).addEventListener('toggle', e => { if (e.target.open) render(); }));
  // 開きっぱなしで日付が変わった場合、「今日」を見ていたなら新しい今日に追従する
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (selectedDate === renderedToday) selectedDate = todayStr(0);
    render();
  });
  document.getElementById('memoInput').addEventListener('input', e => {
    saveMemo(e.target.value);
  });
  document.getElementById('exportCsv').addEventListener('click', exportCsv);

  const importFile = document.getElementById('importFile');
  document.getElementById('importCsv').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    // Excelで保存し直したCSVは Shift_JIS になることがあるため、UTF-8で文字化けしたら読み直す
    const read = encoding => {
      const reader = new FileReader();
      reader.onload = () => {
        let text = String(reader.result);
        if (encoding === 'utf-8' && text.includes('\uFFFD')) {
          read('shift_jis');
          return;
        }
        if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
        const { records, skipped } = csvToRecords(parseCsv(text));
        const count = Object.keys(records).length;
        if (count === 0) {
          alert('読み込めるデータが見つかりませんでした。エクスポートしたCSVファイルを選んでください。');
          importFile.value = '';
          return;
        }
        pendingImportRecords = records;
        openImportModal(count, skipped);
      };
      reader.readAsText(file, encoding);
    };
    read('utf-8');
  });
  document.getElementById('modalReplace').addEventListener('click', () => applyImport('replace'));
  document.getElementById('modalMerge').addEventListener('click', () => applyImport('merge'));
  document.getElementById('modalCancel').addEventListener('click', closeImportModal);

  selectedDate = todayStr(0);
  render();
});
