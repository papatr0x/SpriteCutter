const fileInput = document.getElementById('file-input');
const dropZone = document.getElementById('drop-zone');
const canvasArea = document.getElementById('canvas-area');
const imgCanvas = document.getElementById('img-canvas');
const gridCanvas = document.getElementById('grid-canvas');
const imgCtx = imgCanvas.getContext('2d');
const gridCtx = gridCanvas.getContext('2d');

let currentImage = null;
let selectedFormat = 'png';
let isDragging = false;

// Controls
const origX = document.getElementById('orig-x');
const origY = document.getElementById('orig-y');
const cellW = document.getElementById('cell-w');
const cellH = document.getElementById('cell-h');
const gridColor = document.getElementById('grid-color');
const colorHex = document.getElementById('color-hex');
const gridOpacity = document.getElementById('grid-opacity');
const opacityVal = document.getElementById('opacity-val');
const lineWidth = document.getElementById('line-width');
const lineWidthVal = document.getElementById('linewidth-val');
const zoomRange = document.getElementById('zoom');
const zoomVal = document.getElementById('zoom-val');
const canvasWrapper = document.getElementById('canvas-wrapper');
const showGrid = document.getElementById('show-grid');
const exportGridToggle = document.getElementById('export-grid');
const exportCols = document.getElementById('export-cols');
const exportRows = document.getElementById('export-rows');
const applyBtn = document.getElementById('apply-btn');
const exportBtn = document.getElementById('export-btn');

// Color sync
gridColor.addEventListener('input', () => {
  colorHex.value = gridColor.value;
  drawGrid();
});

colorHex.addEventListener('input', () => {
  if (/^#[0-9a-fA-F]{6}$/.test(colorHex.value)) {
    gridColor.value = colorHex.value;
    drawGrid();
  }
});

gridOpacity.addEventListener('input', () => {
  opacityVal.textContent = gridOpacity.value + '%';
  drawGrid();
});

lineWidth.addEventListener('input', () => {
  lineWidthVal.textContent = lineWidth.value + 'px';
  drawGrid();
});

zoomRange.addEventListener('input', () => {
  const zoom = zoomRange.value;
  zoomVal.textContent = zoom + '%';
  canvasWrapper.style.transform = `scale(${zoom / 100})`;
});

showGrid.addEventListener('change', drawGrid);
applyBtn.addEventListener('click', drawGrid);

// Live update on numeric inputs
[origX, origY, cellW, cellH].forEach(el => {
  el.addEventListener('input', drawGrid);
});

// Format selection
document.querySelectorAll('.fmt-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.fmt-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedFormat = btn.dataset.fmt;
  });
});

// File input
fileInput.addEventListener('change', e => {
  if (e.target.files[0]) loadImage(e.target.files[0]);
});

// Drop zone
dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) loadImage(file);
});

function loadImage(file) {
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
      currentImage = img;
      imgCanvas.width = img.width;
      imgCanvas.height = img.height;
      gridCanvas.width = img.width;
      gridCanvas.height = img.height;

      imgCtx.drawImage(img, 0, 0);
      drawGrid();

      dropZone.style.display = 'none';
      canvasArea.classList.add('visible');
      exportBtn.disabled = false;

      document.getElementById('img-info').textContent = `${img.width} × ${img.height}px`;
      document.getElementById('status-text').textContent = `${file.name} cargado`;
      document.getElementById('cursor-pos').style.display = 'flex';
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function drawGrid() {
  gridCtx.clearRect(0, 0, gridCanvas.width, gridCanvas.height);
  if (!currentImage || !showGrid.checked) { updateInfo(); return; }

  const ox = parseInt(origX.value) || 0;
  const oy = parseInt(origY.value) || 0;
  const cw = Math.max(1, parseInt(cellW.value) || 32);
  const ch = Math.max(1, parseInt(cellH.value) || 32);
  const color = gridColor.value;
  const opacity = (parseInt(gridOpacity.value) || 80) / 100;
  const lw = parseInt(lineWidth.value) || 1;

  // Parse hex to rgba
  const r = parseInt(color.slice(1,3), 16);
  const g = parseInt(color.slice(3,5), 16);
  const b = parseInt(color.slice(5,7), 16);

  gridCtx.strokeStyle = `rgba(${r},${g},${b},${opacity})`;
  gridCtx.lineWidth = lw;
  gridCtx.lineCap = 'square';

  const W = gridCanvas.width;
  const H = gridCanvas.height;

  // Vertical lines
  for (let x = ox; x <= W; x += cw) {
    gridCtx.beginPath();
    gridCtx.moveTo(x + 0.5, oy);
    gridCtx.lineTo(x + 0.5, H);
    gridCtx.stroke();
  }

  // Horizontal lines
  for (let y = oy; y <= H; y += ch) {
    gridCtx.beginPath();
    gridCtx.moveTo(ox, y + 0.5);
    gridCtx.lineTo(W, y + 0.5);
    gridCtx.stroke();
  }

  updateInfo();
}

function updateInfo() {
  if (!currentImage) return;
  const ox = parseInt(origX.value) || 0;
  const oy = parseInt(origY.value) || 0;
  const cw = Math.max(1, parseInt(cellW.value) || 32);
  const ch = Math.max(1, parseInt(cellH.value) || 32);
  const W = currentImage.width;
  const H = currentImage.height;
  const cols = Math.ceil((W - ox) / cw);
  const rows = Math.ceil((H - oy) / ch);

  if (!exportCols.dataset.manual) exportCols.value = cols > 0 ? cols : 1;
  if (!exportRows.dataset.manual) exportRows.value = rows > 0 ? rows : 1;

  document.getElementById('grid-info').innerHTML =
    `imagen: ${W} × ${H}px<br>` +
    `celda: ${cw} × ${ch}px<br>` +
    `columnas: ${cols > 0 ? cols : '—'}<br>` +
    `filas: ${rows > 0 ? rows : '—'}<br>` +
    `total celdas: ${cols > 0 && rows > 0 ? cols * rows : '—'}`;
}

// Cursor position and Drag
gridCanvas.addEventListener('mousedown', e => {
  if (!currentImage) return;
  isDragging = true;
  updateOriginFromMouse(e);
});

window.addEventListener('mousemove', e => {
  if (isDragging) {
    updateOriginFromMouse(e);
  }
  
  // Cursor pos update (logic already exists below, moved here for clarity)
  updateCursorPos(e);
});

window.addEventListener('mouseup', () => {
  isDragging = false;
});

function updateOriginFromMouse(e) {
  const rect = imgCanvas.getBoundingClientRect();
  const scaleX = imgCanvas.width / rect.width;
  const scaleY = imgCanvas.height / rect.height;
  const px = Math.floor((e.clientX - rect.left) * scaleX);
  const py = Math.floor((e.clientY - rect.top) * scaleY);
  
  origX.value = Math.max(0, px);
  origY.value = Math.max(0, py);
  drawGrid();
}

function updateCursorPos(e) {
  if (!currentImage) return;
  const rect = imgCanvas.getBoundingClientRect();
  const scaleX = imgCanvas.width / rect.width;
  const scaleY = imgCanvas.height / rect.height;
  const px = Math.floor((e.clientX - rect.left) * scaleX);
  const py = Math.floor((e.clientY - rect.top) * scaleY);
  
  const cw = Math.max(1, parseInt(cellW.value) || 32);
  const ch = Math.max(1, parseInt(cellH.value) || 32);
  const ox = parseInt(origX.value) || 0;
  const oy = parseInt(origY.value) || 0;
  const col = Math.floor((px - ox) / cw);
  const row = Math.floor((py - oy) / ch);
  
  document.getElementById('cursor-xy').textContent =
    `${px}, ${py}px  |  celda [${col >= 0 ? col : '—'}, ${row >= 0 ? row : '—'}]`;
}

// Remove old cursor pos listener
// (The logic was previously in gridCanvas.parentElement.addEventListener('mousemove', ...))

// Manual export overrides
exportCols.addEventListener('input', () => exportCols.dataset.manual = 'true');
exportRows.addEventListener('input', () => exportRows.dataset.manual = 'true');

// EXPORT
exportBtn.addEventListener('click', () => {
  if (!currentImage) return;

  const ox = parseInt(origX.value) || 0;
  const oy = parseInt(origY.value) || 0;
  const cw = Math.max(1, parseInt(cellW.value) || 32);
  const ch = Math.max(1, parseInt(cellH.value) || 32);
  const eCols = Math.max(1, parseInt(exportCols.value) || 1);
  const eRows = Math.max(1, parseInt(exportRows.value) || 1);

  const includeGrid = exportGridToggle.checked;
  const fmt = selectedFormat;
  const mimeMap = { png: 'image/png', jpeg: 'image/jpeg', bmp: 'image/bmp', webp: 'image/webp' };
  const extMap = { png: 'png', jpeg: 'jpg', bmp: 'bmp', webp: 'webp' };
  const mime = mimeMap[fmt];
  const ext = extMap[fmt];

  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = eCols * cw;
  exportCanvas.height = eRows * ch;
  const ctx = exportCanvas.getContext('2d');

  // Draw image cropped
  ctx.drawImage(
    imgCanvas,
    ox, oy, exportCanvas.width, exportCanvas.height, // source
    0, 0, exportCanvas.width, exportCanvas.height  // destination
  );

  if (includeGrid) {
    ctx.drawImage(
      gridCanvas,
      ox, oy, exportCanvas.width, exportCanvas.height, // source
      0, 0, exportCanvas.width, exportCanvas.height  // destination
    );
  }

  exportCanvas.toBlob(blob => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grid-export-${cellW.value}x${cellH.value}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    document.getElementById('status-text').textContent = `exportado como ${ext.toUpperCase()}`;
  }, mime, 0.95);
});
