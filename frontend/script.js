/* =========================================================
   EduCluster — script.js
   Frontend Logic: Form, API, Visualisasi, Partikel
   ========================================================= */

const API_BASE = 'http://localhost:5000';

const MATKUL = [
  { key: 'Struktur_Aljabar',      label: 'Struktur Aljabar',       short: 'S.Aljabar' },
  { key: 'Metode_Numerik',        label: 'Metode Numerik',          short: 'M.Numerik' },
  { key: 'Geometri_Analitik',     label: 'Geometri Analitik',       short: 'G.Analitik' },
  { key: 'Algoritma_Pemrograman', label: 'Algoritma & Pemrograman', short: 'Algoritma' },
  { key: 'Persamaan_Diferensial', label: 'Persamaan Diferensial',   short: 'P.Diferensial' },
  { key: 'Statistika',            label: 'Statistika',              short: 'Statistika' },
  { key: 'Kalkulus',              label: 'Kalkulus',                short: 'Kalkulus' },
];

const COLOR_MAP = {
  Dasar : { bar: '#ff5f6d', cls: 'dasar' },
  Cukup : { bar: '#f5c542', cls: 'cukup' },
  Lanjut: { bar: '#2dd4a0', cls: 'lanjut' },
};

/* ── DOM Refs ──────────────────────────────────────────── */
const inputGrid   = document.getElementById('inputGrid');
const btnPredict  = document.getElementById('btnPredict');
const btnReset    = document.getElementById('btnReset');
const btnRetry    = document.getElementById('btnRetry');
const resultCard  = document.getElementById('resultCard');
const inlineError = document.getElementById('inlineError');
const modelStatus = document.getElementById('modelStatus');
const statSil     = document.getElementById('statSil');

/* ── Build Inputs ──────────────────────────────────────── */
function buildInputs() {
  inputGrid.innerHTML = '';
  MATKUL.forEach((mk, i) => {
    const div = document.createElement('div');
    div.className = 'input-group';
    div.innerHTML = `
      <label class="input-label" for="inp-${mk.key}">
        <span class="lbl-num">${String(i + 1).padStart(2, '0')}</span>
        ${mk.label}
      </label>
      <div class="input-row">
        <input
          id="inp-${mk.key}"
          class="input-field"
          type="number"
          min="0" max="100" step="0.5"
          placeholder="Masukkan nilai..."
          data-key="${mk.key}"
        />
        <span class="input-suffix">/ 100</span>
      </div>
      <input
        type="range" min="0" max="100" step="0.5" value="0"
        class="input-slider"
        data-slider="${mk.key}"
      />
    `;
    inputGrid.appendChild(div);

    // Sync slider ↔ input
    const numInput = div.querySelector('.input-field');
    const slider   = div.querySelector('.input-slider');

    numInput.addEventListener('input', () => {
      const v = parseFloat(numInput.value);
      if (!isNaN(v)) slider.value = Math.min(100, Math.max(0, v));
      validateField(numInput);
    });
    slider.addEventListener('input', () => {
      numInput.value = slider.value;
      validateField(numInput);
    });
  });
}

function validateField(el) {
  const v = parseFloat(el.value);
  el.classList.remove('error', 'valid');
  if (el.value === '') return;
  if (isNaN(v) || v < 0 || v > 100) {
    el.classList.add('error');
  } else {
    el.classList.add('valid');
  }
}

function getValues() {
  const vals = {};
  let errors = [];
  MATKUL.forEach(mk => {
    const el = document.getElementById(`inp-${mk.key}`);
    const v  = el.value.trim();
    if (v === '') {
      errors.push(`${mk.label} belum diisi`);
      el.classList.add('error');
    } else {
      const num = parseFloat(v);
      if (isNaN(num) || num < 0 || num > 100) {
        errors.push(`${mk.label} harus antara 0–100`);
        el.classList.add('error');
      } else {
        vals[mk.key] = num;
      }
    }
  });
  return { vals, errors };
}

function resetForm() {
  MATKUL.forEach(mk => {
    const el = document.getElementById(`inp-${mk.key}`);
    el.value = '';
    el.classList.remove('error', 'valid');
    const slider = document.querySelector(`[data-slider="${mk.key}"]`);
    if (slider) slider.value = 0;
  });
  hideError();
  resultCard.hidden = true;
}

/* ── Error UI ──────────────────────────────────────────── */
function showError(msg) {
  inlineError.textContent = '⚠ ' + msg;
  inlineError.hidden = false;
}
function hideError() { inlineError.hidden = true; }

/* ── Predict ───────────────────────────────────────────── */
async function predict() {
  hideError();
  const { vals, errors } = getValues();

  if (errors.length > 0) {
    showError(errors[0]);
    return;
  }

  // Loading state
  btnPredict.disabled = true;
  btnPredict.classList.add('btn--loading');
  btnPredict.querySelector('.btn-text').textContent = 'Menganalisis';

  try {
    const res = await fetch(`${API_BASE}/predict`, {
      method : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify(vals),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }

    renderResult(data);

  } catch (err) {
    showError(err.message || 'Gagal terhubung ke server. Pastikan backend berjalan.');
  } finally {
    btnPredict.disabled = false;
    btnPredict.classList.remove('btn--loading');
    btnPredict.querySelector('.btn-text').textContent = 'Analisis Cluster';
  }
}

/* ── Render Result ─────────────────────────────────────── */
function renderResult(data) {
  const { kategori, cluster, emoji, rekomendasi, nilai_input, analisis, rata_rata, cluster_info } = data;
  const colorInfo = COLOR_MAP[kategori] || COLOR_MAP['Cukup'];

  // Badge
  const badge = document.getElementById('resultBadge');
  badge.textContent = emoji;
  badge.className   = `result-badge ${colorInfo.cls}`;

  // Cluster & kategori
  document.getElementById('resultCluster').textContent   = `Cluster ${cluster}`;
  const katEl = document.getElementById('resultKategori');
  katEl.textContent = `Level ${kategori}`;
  katEl.className   = `result-kategori ${colorInfo.cls}`;

  // Radar
  drawRadar(nilai_input, colorInfo.bar);

  // Bars
  renderBars(nilai_input, colorInfo.bar);

  // Analisis
  renderAnalisis(analisis);

  // Rekomendasi
  document.getElementById('rekomendasiText').textContent = rekomendasi;

  // Rata-rata
  document.getElementById('avgValue').textContent   = rata_rata.toFixed(1);
  document.getElementById('avgCluster').textContent = cluster_info.rata_rata_cluster.toFixed(1);

  resultCard.hidden = false;
  setTimeout(() => resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
}

/* ── Radar Chart (SVG) ─────────────────────────────────── */
function drawRadar(nilai, color) {
  const svg    = document.getElementById('radarChart');
  svg.innerHTML = '';

  const cx = 190, cy = 160, R = 115;
  const n  = MATKUL.length;
  const angles = MATKUL.map((_, i) => (Math.PI * 2 * i) / n - Math.PI / 2);
  const levels = [20, 40, 60, 80, 100];

  // Grid rings
  levels.forEach(level => {
    const r = (level / 100) * R;
    const pts = angles.map(a => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`).join(' ');
    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    poly.setAttribute('points', pts);
    poly.setAttribute('fill', 'none');
    poly.setAttribute('stroke', '#2a2a3f');
    poly.setAttribute('stroke-width', '1');
    svg.appendChild(poly);

    // Level label
    const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    txt.setAttribute('x', cx + 4);
    txt.setAttribute('y', cy - r + 4);
    txt.setAttribute('fill', '#5a5a78');
    txt.setAttribute('font-size', '9');
    txt.setAttribute('font-family', 'JetBrains Mono, monospace');
    txt.textContent = level;
    svg.appendChild(txt);
  });

  // Axis lines
  angles.forEach((a, i) => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', cx); line.setAttribute('y1', cy);
    line.setAttribute('x2', cx + R * Math.cos(a));
    line.setAttribute('y2', cy + R * Math.sin(a));
    line.setAttribute('stroke', '#2a2a3f');
    line.setAttribute('stroke-width', '1');
    svg.appendChild(line);
  });

  // Data polygon
  const dataPoints = MATKUL.map((mk, i) => {
    const v = (nilai[mk.key] || 0) / 100 * R;
    return { x: cx + v * Math.cos(angles[i]), y: cy + v * Math.sin(angles[i]) };
  });
  const polyPts = dataPoints.map(p => `${p.x},${p.y}`).join(' ');

  // Fill
  const fill = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  fill.setAttribute('points', polyPts);
  fill.setAttribute('fill', color);
  fill.setAttribute('fill-opacity', '0.15');
  svg.appendChild(fill);

  // Stroke
  const stroke = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  stroke.setAttribute('points', polyPts);
  stroke.setAttribute('fill', 'none');
  stroke.setAttribute('stroke', color);
  stroke.setAttribute('stroke-width', '2');
  svg.appendChild(stroke);

  // Dots
  dataPoints.forEach(p => {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', p.x); circle.setAttribute('cy', p.y);
    circle.setAttribute('r', '4');
    circle.setAttribute('fill', color);
    svg.appendChild(circle);
  });

  // Labels
  MATKUL.forEach((mk, i) => {
    const a    = angles[i];
    const dist = R + 22;
    const x    = cx + dist * Math.cos(a);
    const y    = cy + dist * Math.sin(a);

    const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    txt.setAttribute('x', x);
    txt.setAttribute('y', y + 4);
    txt.setAttribute('fill', '#9090b0');
    txt.setAttribute('font-size', '10');
    txt.setAttribute('font-family', 'Sora, sans-serif');
    txt.setAttribute('text-anchor', Math.abs(Math.cos(a)) < 0.1 ? 'middle'
      : Math.cos(a) > 0 ? 'start' : 'end');
    txt.textContent = mk.short;
    svg.appendChild(txt);
  });
}

/* ── Bar Chart ──────────────────────────────────────────── */
function renderBars(nilai, color) {
  const barsList = document.getElementById('barsList');
  barsList.innerHTML = '';

  const sorted = [...MATKUL].sort((a, b) => (nilai[b.key] || 0) - (nilai[a.key] || 0));

  sorted.forEach(mk => {
    const v   = nilai[mk.key] || 0;
    const div = document.createElement('div');
    div.className = 'bar-item';
    div.innerHTML = `
      <span class="bar-label">${mk.label}</span>
      <div class="bar-track">
        <div class="bar-fill" style="background:${color}; width:0%"></div>
      </div>
      <span class="bar-val" style="color:${color}">${v.toFixed(1)}</span>
    `;
    barsList.appendChild(div);

    // Animate
    setTimeout(() => {
      div.querySelector('.bar-fill').style.width = `${v}%`;
    }, 80);
  });
}

/* ── Analisis ───────────────────────────────────────────── */
function renderAnalisis(analisis) {
  const mkName = key => MATKUL.find(m => m.key === key.replace(/ /g, '_'))?.label || key;

  ['terlemah', 'terkuat'].forEach(type => {
    const el = document.getElementById(`${type}Items`);
    el.innerHTML = '';
    analisis[type].forEach(item => {
      const d = document.createElement('div');
      d.className = 'analisis-item';
      d.innerHTML = `
        <span class="matkul">${item.matkul}</span>
        <span class="nilai">${item.nilai.toFixed(1)}</span>
      `;
      el.appendChild(d);
    });
  });
}

/* ── Health Check ───────────────────────────────────────── */
async function checkHealth() {
  try {
    const res  = await fetch(`${API_BASE}/health`);
    const data = await res.json();

    if (data.status === 'ok' && data.model === 'loaded') {
      modelStatus.textContent = '⬤ Model Aktif';
      modelStatus.classList.add('ok');

      if (data.metrics?.silhouette_score) {
        statSil.textContent = data.metrics.silhouette_score.toFixed(3);
      }
    } else {
      modelStatus.textContent = '⬤ Model Error';
      modelStatus.classList.add('err');
    }
  } catch {
    modelStatus.textContent = '⬤ Server Offline';
    modelStatus.classList.add('err');
  }
}

/* ── Particle System ────────────────────────────────────── */
function initParticles() {
  const canvas = document.getElementById('particles');
  const ctx    = canvas.getContext('2d');

  let W, H, particles = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function Particle() {
    this.reset = function() {
      this.x     = Math.random() * W;
      this.y     = Math.random() * H;
      this.r     = Math.random() * 1.5 + 0.3;
      this.vx    = (Math.random() - 0.5) * 0.3;
      this.vy    = (Math.random() - 0.5) * 0.3;
      this.alpha = Math.random() * 0.5 + 0.1;
    };
    this.reset();
  }

  for (let i = 0; i < 80; i++) particles.push(new Particle());

  function draw() {
    ctx.clearRect(0, 0, W, H);

    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(108, 99, 255, ${p.alpha})`;
      ctx.fill();

      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) p.reset();
    });

    // Draw faint lines between close particles
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx   = particles[i].x - particles[j].x;
        const dy   = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 100) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(108, 99, 255, ${0.06 * (1 - dist / 100)})`;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', resize);
  draw();
}

/* ── Event Listeners ────────────────────────────────────── */
btnPredict.addEventListener('click', predict);
btnReset.addEventListener('click', resetForm);
btnRetry.addEventListener('click', () => {
  resultCard.hidden = true;
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* ── Init ───────────────────────────────────────────────── */
buildInputs();
checkHealth();
initParticles();
