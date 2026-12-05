// Konfigurasi dataset Excel aktif
const DEFAULT_EXCEL_FILE = 'Dataset_Visualisasi_LPK_Star_Skills_Innovations_2023_2026.xlsx';
const TARGET_SHEET_NAME = 'DATA PESERTA 2023 - 2026';

// Urutan & warna pill sesuai gambar contoh
const JURUSAN_CONFIG = [
  { name: 'Instalasi Tenaga Listrik', color: '#F97316' },
  { name: 'Teknik Pendingin AC', color: '#0F766E' },
  { name: 'Admin Perkantoran', color: '#2563EB' },
  { name: 'Digital Marketing', color: '#5C3A21' },
  { name: 'Kendaraan Ringan Injeksi', color: '#DC2626' },
  { name: 'Practical Office Advance', color: '#F472B6' }
];

let rawRecords = [];
let yearsList = [];
let selectedYear = 'ALL'; // 'ALL' atau angka tahun (2023, 2024, 2025, 2026)
let highlightedMajor = null;
let hiddenMajors = new Set();
let trendChartInstance = null;

function getMajorColor(majorName, index = 0) {
  const found = JURUSAN_CONFIG.find(
    (item) => item.name.toLowerCase() === String(majorName).trim().toLowerCase()
  );
  if (found) return found.color;
  const fallbackPalette = ['#D97706', '#059669', '#4F46E5', '#7C2D12', '#E11D48', '#DB2777'];
  return fallbackPalette[index % fallbackPalette.length];
}

function normalizeRows(rows) {
  return rows
    .map((row) => {
      const tahun = Number(row['Tahun'] ?? row.t);
      const jurusan = String(row['Jurusan'] ?? row.j ?? '').trim();
      if (!tahun || !jurusan) return null;
      return { tahun, jurusan };
    })
    .filter(Boolean);
}

function parseWorkbookBuffer(arrayBuffer) {
  const workbook = XLSX.read(arrayBuffer, { type: 'array' });
  const sheetName = workbook.SheetNames.includes(TARGET_SHEET_NAME)
    ? TARGET_SHEET_NAME
    : workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
  return normalizeRows(jsonRows);
}

async function loadInitialDataset() {
  try {
    const response = await fetch(encodeURI(DEFAULT_EXCEL_FILE));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = await response.arrayBuffer();
    rawRecords = parseWorkbookBuffer(buffer);
  } catch (err) {
    if (Array.isArray(window.__FALLBACK_EXCEL_DATA__)) {
      rawRecords = normalizeRows(window.__FALLBACK_EXCEL_DATA__);
    }
  }

  if (rawRecords.length > 0) {
    initializeDashboard();
  }
}

function initializeDashboard() {
  yearsList = [...new Set(rawRecords.map((r) => r.tahun))].sort((a, b) => a - b);

  const subtitleEl = document.getElementById('yearRangeSubtitle');
  if (yearsList.length > 1) {
    subtitleEl.textContent = `Tahun ${yearsList[0]} - ${yearsList[yearsList.length - 1]}`;
  } else if (yearsList.length === 1) {
    subtitleEl.textContent = `Tahun ${yearsList[0]}`;
  }

  renderLegendPills();
  renderYearFilterPills();
  renderLineChart();
  renderStudentInfoBar();
}

function getOrderedMajors() {
  const excelMajors = [...new Set(rawRecords.map((r) => r.jurusan))];
  const ordered = JURUSAN_CONFIG.map((c) => c.name).filter((name) =>
    excelMajors.some((m) => m.toLowerCase() === name.toLowerCase())
  );
  excelMajors.forEach((m) => {
    if (!ordered.some((o) => o.toLowerCase() === m.toLowerCase())) {
      ordered.push(m);
    }
  });
  return ordered;
}

function toggleMajorVisibility(major) {
  if (hiddenMajors.has(major)) {
    hiddenMajors.delete(major);
  } else {
    // Sisakan minimal 1 kurva aktif
    const activeCount = getOrderedMajors().filter((m) => !hiddenMajors.has(m)).length;
    if (activeCount > 1) {
      hiddenMajors.add(major);
    }
  }
  if (hiddenMajors.has(highlightedMajor)) {
    highlightedMajor = null;
  }
  renderLegendPills();
  renderLineChart();
  renderStudentInfoBar();
}

function renderLegendPills() {
  const container = document.getElementById('legendContainer');
  container.innerHTML = '';
  const majors = getOrderedMajors();

  majors.forEach((major, idx) => {
    const color = getMajorColor(major, idx);
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'legend-pill' + (hiddenMajors.has(major) ? ' inactive' : '');
    pill.innerHTML = `<span class="legend-dot" style="background:${color}"></span><span>${major}</span>`;
    pill.title = `Klik untuk menampilkan/menyembunyikan kurva ${major}`;

    pill.addEventListener('click', () => toggleMajorVisibility(major));
    container.appendChild(pill);
  });
}

function renderYearFilterPills() {
  const container = document.getElementById('yearFilterPills');
  container.innerHTML = '';

  const options = [
    { value: 'ALL', label: 'Semua Tahun' },
    ...yearsList.map((yr) => ({ value: yr, label: String(yr) }))
  ];

  options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'yr-chip' + (selectedYear === opt.value ? ' active' : '');
    btn.textContent = opt.label;
    btn.addEventListener('click', () => {
      selectedYear = opt.value;
      highlightedMajor = null;
      syncSelectionUI();
    });
    container.appendChild(btn);
  });
}

function syncSelectionUI() {
  document.querySelectorAll('.yr-chip').forEach((btn) => {
    const val = btn.textContent === 'Semua Tahun' ? 'ALL' : Number(btn.textContent);
    btn.classList.toggle('active', val === selectedYear);
  });
  if (trendChartInstance) {
    trendChartInstance.update();
  }
  renderStudentInfoBar();
}

// Plugin kustom Chart.js untuk menampilkan label angka jumlah siswa langsung di atas titik
// saat suatu tahun dipilih atau saat hanya 1-2 kurva yang aktif agar tetap rapi dan terbaca
const pointValueLabelPlugin = {
  id: 'pointValueLabelPlugin',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    const visibleDatasets = chart.data.datasets
      .map((ds, i) => ({ ds, i, meta: chart.getDatasetMeta(i) }))
      .filter((item) => !item.meta.hidden);

    const showAllPoints = visibleDatasets.length <= 2;
    const targetYearIdx = selectedYear !== 'ALL' ? yearsList.indexOf(selectedYear) : -1;

    if (!showAllPoints && targetYearIdx === -1) return;

    ctx.save();
    ctx.font = "700 11px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    visibleDatasets.forEach(({ ds, meta }) => {
      meta.data.forEach((pointElement, index) => {
        if (!showAllPoints && index !== targetYearIdx) return;
        const val = ds.data[index];
        const x = pointElement.x;
        const y = pointElement.y - 8;
        const text = `${val}`;

        // Pill latar kecil putih transparan di belakang angka agar kontras
        const textWidth = ctx.measureText(text).width;
        const padX = 5;
        const boxW = textWidth + padX * 2;
        const boxH = 16;

        ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
        ctx.beginPath();
        ctx.roundRect(x - boxW / 2, y - boxH + 2, boxW, boxH, 5);
        ctx.fill();

        ctx.strokeStyle = ds.borderColor;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#1A1612';
        ctx.fillText(text, x, y);
      });
    });

    ctx.restore();
  }
};

function renderLineChart() {
  const ctx = document.getElementById('trendChart').getContext('2d');
  const majors = getOrderedMajors();

  const datasets = majors.map((major, idx) => {
    const color = getMajorColor(major, idx);
    const dataPoints = yearsList.map(
      (yr) => rawRecords.filter((r) => r.tahun === yr && r.jurusan === major).length
    );

    return {
      label: major,
      data: dataPoints,
      borderColor: color,
      backgroundColor: color,
      borderWidth: 2.3,
      tension: 0.04,
      hidden: hiddenMajors.has(major),
      pointRadius: (ctxPoint) => {
        if (selectedYear !== 'ALL' && yearsList[ctxPoint.dataIndex] === selectedYear) {
          return 6.5;
        }
        return 4.5;
      },
      pointHoverRadius: 7.5,
      pointBackgroundColor: color,
      pointBorderColor: '#FFFFFF',
      pointBorderWidth: 1.6
    };
  });

  if (trendChartInstance) {
    trendChartInstance.destroy();
  }

  trendChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: yearsList.map(String),
      datasets
    },
    plugins: [pointValueLabelPlugin],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: {
          top: 12,
          right: 14,
          left: 4,
          bottom: 0
        }
      },
      interaction: {
        mode: 'index',
        intersect: false
      },
      onClick: (event, elements, chart) => {
        if (elements && elements.length > 0) {
          const idx = elements[0].index;
          const dsIdx = elements[0].datasetIndex;
          const clickedYr = yearsList[idx];
          const clickedMajor = chart.data.datasets[dsIdx].label;

          if (selectedYear === clickedYr && highlightedMajor === clickedMajor) {
            selectedYear = 'ALL';
            highlightedMajor = null;
          } else {
            selectedYear = clickedYr;
            highlightedMajor = clickedMajor;
          }
          syncSelectionUI();
          return;
        }

        const xScale = chart.scales.x;
        if (xScale && event.x >= xScale.left && event.x <= xScale.right) {
          const clickedIndex = xScale.getValueForPixel(event.x);
          if (clickedIndex >= 0 && clickedIndex < yearsList.length) {
            const clickedYr = yearsList[clickedIndex];
            selectedYear = selectedYear === clickedYr ? 'ALL' : clickedYr;
            highlightedMajor = null;
            syncSelectionUI();
          }
        }
      },
      onHover: (event, elements, chart) => {
        const xScale = chart.scales.x;
        const overX = xScale && event.x >= xScale.left && event.x <= xScale.right;
        event.native.target.style.cursor = elements.length > 0 || overX ? 'pointer' : 'default';
      },
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: 'rgba(26, 22, 18, 0.94)',
          titleFont: { family: 'Plus Jakarta Sans', size: 13, weight: '700' },
          bodyFont: { family: 'Plus Jakarta Sans', size: 12 },
          footerFont: { family: 'Plus Jakarta Sans', size: 12, weight: '700' },
          padding: 12,
          cornerRadius: 10,
          callbacks: {
            title: (items) => `Tahun ${items[0].label}`,
            label: (ctxItem) => ` ${ctxItem.dataset.label}: ${ctxItem.parsed.y} siswa`,
            footer: (items) => {
              const sum = items.reduce((acc, item) => acc + item.parsed.y, 0);
              return `Total Tahun ${items[0].label}: ${sum} siswa`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(130, 114, 92, 0.14)',
            drawTicks: false
          },
          border: {
            color: 'rgba(130, 114, 92, 0.35)'
          },
          ticks: {
            padding: 10,
            color: (ctxTick) =>
              selectedYear !== 'ALL' && yearsList[ctxTick.index] === selectedYear
                ? '#C87A19'
                : '#231F1A',
            font: (ctxTick) => ({
              family: 'Plus Jakarta Sans',
              size: 13,
              weight:
                selectedYear !== 'ALL' && yearsList[ctxTick.index] === selectedYear
                  ? '800'
                  : '700'
            })
          },
          title: {
            display: true,
            text: 'Tahun',
            color: '#4A4238',
            font: {
              family: 'Plus Jakarta Sans',
              size: 13,
              weight: '700'
            },
            padding: { top: 4 }
          }
        },
        y: {
          beginAtZero: true,
          suggestedMax: 140,
          border: {
            display: false
          },
          grid: {
            color: 'rgba(130, 114, 92, 0.24)',
            borderDash: [4, 4],
            drawTicks: false
          },
          ticks: {
            padding: 10,
            stepSize: 20,
            color: '#5C5245',
            font: {
              family: 'Plus Jakarta Sans',
              size: 12,
              weight: '600'
            }
          },
          title: {
            display: true,
            text: 'Jumlah Siswa',
            color: '#4A4238',
            font: {
              family: 'Plus Jakarta Sans',
              size: 13,
              weight: '700'
            }
          }
        }
      }
    }
  });
}

function renderStudentInfoBar() {
  const filteredRecords =
    selectedYear === 'ALL'
      ? rawRecords
      : rawRecords.filter((r) => r.tahun === selectedYear);

  const labelEl = document.getElementById('selectedYearLabel');
  if (selectedYear === 'ALL') {
    labelEl.textContent = `Keterangan Jumlah Siswa (${yearsList[0]} - ${yearsList[yearsList.length - 1]})`;
  } else {
    labelEl.textContent = `Keterangan Jumlah Siswa Tahun ${selectedYear}`;
  }

  const majors = getOrderedMajors();
  const visibleTotal = filteredRecords.filter((r) => !hiddenMajors.has(r.jurusan)).length;
  document.getElementById('selectedYearTotal').textContent =
    `Total: ${visibleTotal.toLocaleString('id-ID')} Siswa`;

  const container = document.getElementById('majorCountPills');
  container.innerHTML = '';

  majors.forEach((major, idx) => {
    const color = getMajorColor(major, idx);
    const count = filteredRecords.filter((r) => r.jurusan === major).length;
    const isHidden = hiddenMajors.has(major);
    const isHighlighted = highlightedMajor === major;

    const chip = document.createElement('div');
    chip.className =
      'count-chip' +
      (isHighlighted ? ' highlighted' : '') +
      (isHidden ? ' dimmed' : '');
    chip.title = `Klik untuk menampilkan/menyembunyikan ${major}`;
    chip.innerHTML = `
      <div class="chip-left">
        <span class="legend-dot" style="background:${color}"></span>
        <span class="chip-name">${major}</span>
      </div>
      <span class="chip-value">${count.toLocaleString('id-ID')} siswa</span>
    `;

    chip.addEventListener('click', () => toggleMajorVisibility(major));
    container.appendChild(chip);
  });
}

document.addEventListener('DOMContentLoaded', loadInitialDataset);
