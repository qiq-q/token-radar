'use strict';
const R = window.RADAR;
const $ = (id) => document.getElementById(id);
const money = (n) => n >= 1e9 ? '$' + (n / 1e9).toFixed(2) + 'B'
  : n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M'
  : n >= 1e3 ? '$' + (n / 1e3).toFixed(1) + 'K' : '$' + n;
const pct = (v) => v === null || v === undefined ? '—'
  : '<span class="' + (v >= 0 ? 'pos' : 'neg') + '">' + (v >= 0 ? '+' : '') + v.toFixed(1) + '%</span>';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

$('meta').textContent = R.board_size + ' protocols ranked (' + R.watchlist_size + ' watchlist + '
  + R.early_size + ' early) · snapshot ' + R.as_of + ' · floor ' + money(R.floor_usd);

for (const c of [...new Set(R.rows.map((r) => r.category).filter(Boolean))].sort()) {
  const o = document.createElement('option'); o.value = c; o.textContent = c; $('cat').appendChild(o);
}
for (const c of [...new Set(R.rows.flatMap((r) => r.chains))].sort()) {
  const o = document.createElement('option'); o.value = c; o.textContent = c; $('chain').appendChild(o);
}

function showDetail(r) {
  document.querySelectorAll('#rows tr').forEach((tr) =>
    tr.classList.toggle('selected', tr.dataset.slug === r.slug));
  $('detail').innerHTML = '<h2>#' + r.rank + ' ' + esc(r.name) + '</h2>'
    + '<p>' + esc(r.category || 'Uncategorized') + ' · ' + esc(r.chains.join(', ')) + '</p>'
    + '<p>TVL ' + money(r.tvl_usd) + ' · 7d ' + pct(r.change_7d)
    + (r.age_days === null ? '' : ' · tracked ' + r.age_days + ' days') + '</p>'
    + '<p><strong>Implied launch value ' + money(r.implied_value_usd) + '</strong><br>'
    + 'multiple ' + r.model.category_multiple + ' × growth ' + r.model.growth.toFixed(3)
    + ' × maturity ' + r.model.maturity.toFixed(3) + ' × reach ' + r.model.reach.toFixed(3) + '</p>'
    + '<h3>Farm plan</h3><ol>' + r.farm_steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>';
}

function render() {
  const q = $('q').value.trim().toLowerCase();
  const cat = $('cat').value, chain = $('chain').value, watch = $('watchOnly').checked;
  const rows = R.rows.filter((r) =>
    (!q || r.name.toLowerCase().includes(q) || r.slug.includes(q))
    && (!cat || r.category === cat)
    && (!chain || r.chains.includes(chain))
    && (!watch || r.on_watchlist));
  $('count').textContent = rows.length + ' shown';
  $('rows').innerHTML = rows.map((r) =>
    '<tr data-slug="' + esc(r.slug) + '"><td>' + r.rank + '</td>'
    + '<td>' + esc(r.name) + (r.on_watchlist ? '<span class="badge">watchlist</span>' : '') + '</td>'
    + '<td>' + esc(r.category || '—') + '</td><td>' + esc(r.chains.join(', ')) + '</td>'
    + '<td>' + money(r.tvl_usd) + '</td><td>' + pct(r.change_7d) + '</td>'
    + '<td><strong>' + money(r.implied_value_usd) + '</strong></td></tr>').join('');
  document.querySelectorAll('#rows tr').forEach((tr) =>
    tr.addEventListener('click', () => showDetail(R.rows.find((r) => r.slug === tr.dataset.slug))));
}
for (const id of ['q', 'cat', 'chain', 'watchOnly']) $(id).addEventListener('input', render);
render();
if (R.rows.length) showDetail(R.rows[0]);
$('live').innerHTML = R.live.map((p) =>
  '<li>' + esc(p.name) + ' — ' + money(p.mcap_usd || 0) + ' mcap</li>').join('');
