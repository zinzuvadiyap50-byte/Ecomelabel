import { loadPdfDocument, renderPageToCanvas, generateSampleMeeshoPdf, exportFinalPdf } from './pdfProcessor.js';
import { CropEditor } from './cropEditor.js';

// Application State
const state = {
  pdfDocProxy: null,
  fileName: 'Meesho_Sample_Labels.pdf',
  numPages: 0,
  activePage: 1,
  rotation: 0,
  zoom: 1.0,
  
  // Crop settings per page
  crop: { x: 5, y: 5, w: 90, h: 48 },
  applyAllPages: true,
  outputPreset: 'thermal-4x6',

  // Added Top, Bottom, Left, Right Sections Config
  activeSide: 'top',
  sections: {
    top: {
      enabled: true,
      height: 20, // mm
      width: 20,
      bgColor: '#ffffff',
      text: '⭐ THANK YOU FOR YOUR ORDER! FOR RETURNS/QUERIES: +91 98765 43210 ⭐',
      textColor: '#f43397',
      fontSize: 12,
      fontWeight: 'bold',
      textAlign: 'center',
      imageDataUrl: null,
      imageObj: null,
      imageScale: 0.8,
      imageAlign: 'center',
      border: true
    },
    bottom: {
      enabled: true,
      height: 18,
      width: 18,
      bgColor: '#f9fafb',
      text: '⚠️ DO NOT ACCEPT IF SEAL IS BROKEN | FRAGILE - HANDLE WITH CARE ⚠️',
      textColor: '#111827',
      fontSize: 11,
      fontWeight: 'bold',
      textAlign: 'center',
      imageDataUrl: null,
      imageObj: null,
      imageScale: 0.8,
      imageAlign: 'center',
      border: true
    },
    left: {
      enabled: false,
      height: 20,
      width: 20,
      bgColor: '#ffffff',
      text: '',
      textColor: '#000000',
      fontSize: 12,
      fontWeight: 'normal',
      textAlign: 'center',
      imageDataUrl: null,
      imageObj: null,
      imageScale: 0.8,
      imageAlign: 'center',
      border: true
    },
    right: {
      enabled: false,
      height: 20,
      width: 20,
      bgColor: '#ffffff',
      text: '',
      textColor: '#000000',
      fontSize: 12,
      fontWeight: 'normal',
      textAlign: 'center',
      imageDataUrl: null,
      imageObj: null,
      imageScale: 0.8,
      imageAlign: 'center',
      border: true
    }
  }
};

let cropEditor = null;

// Initialize App on DOM Content Loaded
document.addEventListener('DOMContentLoaded', async () => {
  initUI();
  initCropEditor();
  initEventListeners();
  renderSectionConfigPanel(state.activeSide);

  // Auto load sample Meesho PDF so preview renders instantly on load!
  await loadSamplePdf();
});

function initCropEditor() {
  const container = document.getElementById('pdf-canvas-container');
  const overlayBox = document.getElementById('crop-overlay');

  cropEditor = new CropEditor({
    canvasContainer: container,
    overlayBox: overlayBox,
    onCropChange: (newCrop) => {
      state.crop = { ...newCrop };
      updateCropInputFields();
    }
  });

  cropEditor.setCrop(state.crop);
}

function initUI() {
  // Theme initialization
  const savedTheme = localStorage.getItem('app-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
}

function initEventListeners() {
  // Theme Toggle Button
  document.getElementById('btn-theme-toggle').addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('app-theme', newTheme);
  });

  // Sidebar Collapse Toggle
  document.getElementById('btn-toggle-sidebar').addEventListener('click', () => {
    document.getElementById('control-sidebar').classList.toggle('collapsed');
  });

  // Sidebar Tabs (Crop, Sections, Output)
  document.querySelectorAll('.sidebar-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.sidebar-tabs .tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content-container .tab-pane').forEach(p => p.classList.remove('active'));

      const targetTab = e.currentTarget.dataset.tab;
      e.currentTarget.classList.add('active');
      document.getElementById(targetTab).classList.add('active');
    });
  });

  // File Inputs & Dropzone
  const fileInput = document.getElementById('file-input');
  const fileInputHeader = document.getElementById('file-input-header');

  const onFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  };

  if (fileInput) fileInput.addEventListener('change', onFileChange);
  if (fileInputHeader) fileInputHeader.addEventListener('change', onFileChange);

  // Sample Meesho PDF Button
  const btnSample = document.getElementById('btn-sample-pdf');
  if (btnSample) btnSample.addEventListener('click', loadSamplePdf);

  // Preset Cards Selection
  document.querySelectorAll('.preset-card').forEach(card => {
    card.addEventListener('click', (e) => {
      document.querySelectorAll('.preset-card').forEach(c => c.classList.remove('active'));
      const cardEl = e.currentTarget;
      cardEl.classList.add('active');

      const preset = cardEl.dataset.preset;
      cropEditor.setPreset(preset);
      state.crop = { ...cropEditor.crop };
      updateCropInputFields();
    });
  });

  // Manual Crop Coordinate Input Fields
  ['x', 'y', 'w', 'h'].forEach(field => {
    const input = document.getElementById(`input-crop-${field}`);
    if (input) {
      input.addEventListener('input', () => {
        state.crop[field] = parseFloat(input.value) || 0;
        cropEditor.setCrop(state.crop);
      });
    }
  });

  // Section Side Nav Pills (Top, Bottom, Left, Right)
  document.querySelectorAll('.section-nav-pills .pill-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.section-nav-pills .pill-btn').forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');

      state.activeSide = e.currentTarget.dataset.side;
      renderSectionConfigPanel(state.activeSide);
    });
  });

  // Radio Layout Presets (4x6, A4 2x2, A4 Single)
  document.querySelectorAll('input[name="layout-preset"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      document.querySelectorAll('.radio-card').forEach(c => c.classList.remove('active'));
      e.target.closest('.radio-card').classList.add('active');
      state.outputPreset = e.target.value;
      updateExportSummary();
    });
  });

  // Page Navigation Controls
  document.getElementById('btn-prev-page').addEventListener('click', () => {
    if (state.activePage > 1) {
      state.activePage--;
      renderActivePage();
    }
  });

  document.getElementById('btn-next-page').addEventListener('click', () => {
    if (state.activePage < state.numPages) {
      state.activePage++;
      renderActivePage();
    }
  });

  document.getElementById('btn-rotate-page').addEventListener('click', () => {
    state.rotation = (state.rotation + 90) % 360;
    renderActivePage();
  });

  // Zoom Controls
  document.getElementById('btn-zoom-in').addEventListener('click', () => {
    state.zoom = Math.min(2.5, state.zoom + 0.15);
    applyZoom();
  });

  document.getElementById('btn-zoom-out').addEventListener('click', () => {
    state.zoom = Math.max(0.5, state.zoom - 0.15);
    applyZoom();
  });

  // Download & Print Triggers
  document.getElementById('btn-download-pdf').addEventListener('click', triggerPdfExport);
  document.getElementById('btn-print-pdf').addEventListener('click', triggerDirectPrint);
}

async function handleFileSelected(file) {
  if (file.type !== 'application/pdf') {
    alert('Please select a valid PDF document.');
    return;
  }

  state.fileName = file.name;
  try {
    state.pdfDocProxy = await loadPdfDocument(file);
    setupLoadedPdf();
  } catch (err) {
    console.error('Error loading PDF:', err);
    alert('Failed to load PDF file. Please check if the PDF is valid.');
  }
}

async function loadSamplePdf() {
  state.fileName = 'Meesho_Sample_Labels.pdf';
  try {
    const pdfBytes = await generateSampleMeeshoPdf();
    state.pdfDocProxy = await loadPdfDocument(pdfBytes.buffer);
    setupLoadedPdf();
  } catch (err) {
    console.error('Error generating sample PDF:', err);
  }
}

function setupLoadedPdf() {
  state.numPages = state.pdfDocProxy.numPages;
  state.activePage = 1;

  document.getElementById('file-name-text').textContent = state.fileName;
  
  renderActivePage();
  renderThumbnails();
  updateExportSummary();
}

async function renderActivePage() {
  if (!state.pdfDocProxy) return;

  const canvas = document.getElementById('pdf-render-canvas');
  await renderPageToCanvas(state.pdfDocProxy, state.activePage, canvas, 1.5, state.rotation);

  // Update Page Indicator
  document.getElementById('page-indicator').textContent = `Page ${state.activePage} of ${state.numPages}`;
  document.getElementById('btn-prev-page').disabled = (state.activePage <= 1);
  document.getElementById('btn-next-page').disabled = (state.activePage >= state.numPages);

  // Update Section Banners visual preview
  cropEditor.updateSectionBanners(state.sections);
  applyZoom();
}

function applyZoom() {
  const wrapper = document.getElementById('sheet-render-box');
  wrapper.style.transform = `scale(${state.zoom})`;
  wrapper.style.transformOrigin = 'center top';
  document.getElementById('zoom-level-text').textContent = `${Math.round(state.zoom * 100)}%`;
}

function renderThumbnails() {
  const thumbList = document.getElementById('thumbnail-list');
  thumbList.innerHTML = '';

  for (let i = 1; i <= state.numPages; i++) {
    const thumb = document.createElement('div');
    thumb.className = `thumb-item ${i === state.activePage ? 'active' : ''}`;
    thumb.textContent = `P. ${i}`;
    thumb.addEventListener('click', () => {
      state.activePage = i;
      document.querySelectorAll('.thumb-item').forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
      renderActivePage();
    });
    thumbList.appendChild(thumb);
  }
}

function updateCropInputFields() {
  const inputX = document.getElementById('input-crop-x');
  const inputY = document.getElementById('input-crop-y');
  const inputW = document.getElementById('input-crop-w');
  const inputH = document.getElementById('input-crop-h');

  if (inputX) inputX.value = state.crop.x;
  if (inputY) inputY.value = state.crop.y;
  if (inputW) inputW.value = state.crop.w;
  if (inputH) inputH.value = state.crop.h;
}

/**
 * Render dynamic control panel for Added Section (Top, Bottom, Left, Right)
 */
function renderSectionConfigPanel(side) {
  const container = document.getElementById('section-config-container');
  const sec = state.sections[side];

  container.innerHTML = `
    <div class="panel-section">
      <div class="checkbox-setting">
        <label class="toggle-switch">
          <input type="checkbox" id="sec-chk-enable" ${sec.enabled ? 'checked' : ''}>
          <span class="slider round"></span>
        </label>
        <strong>Enable ${side.toUpperCase()} Section Banner</strong>
      </div>
    </div>

    ${sec.enabled ? `
      <div class="panel-section">
        <div class="input-field">
          <label>Section Size (${side === 'top' || side === 'bottom' ? 'Height' : 'Width'} in mm)</label>
          <input type="number" id="sec-input-size" value="${side === 'top' || side === 'bottom' ? sec.height : sec.width}" min="5" max="100" step="1">
        </div>

        <div class="input-field">
          <label>Background Color</label>
          <input type="color" id="sec-input-bgcolor" value="${sec.bgColor}" style="height:38px; cursor:pointer;">
        </div>

        <div class="input-field">
          <label>Custom Text / Note</label>
          <textarea id="sec-input-text" rows="3" placeholder="Enter text (e.g. Return address, phone, warning notes)...">${sec.text}</textarea>
        </div>

        <div class="inputs-grid-2x2">
          <div class="input-field">
            <label>Text Color</label>
            <input type="color" id="sec-input-textcolor" value="${sec.textColor}" style="height:38px; cursor:pointer;">
          </div>
          <div class="input-field">
            <label>Font Size (pt)</label>
            <input type="number" id="sec-input-fontsize" value="${sec.fontSize}" min="8" max="36">
          </div>
        </div>

        <div class="inputs-grid-2x2">
          <div class="input-field">
            <label>Font Weight</label>
            <select id="sec-select-weight">
              <option value="bold" ${sec.fontWeight === 'bold' ? 'selected' : ''}>Bold</option>
              <option value="normal" ${sec.fontWeight === 'normal' ? 'selected' : ''}>Normal</option>
            </select>
          </div>
          <div class="input-field">
            <label>Alignment</label>
            <select id="sec-select-align">
              <option value="center" ${sec.textAlign === 'center' ? 'selected' : ''}>Center</option>
              <option value="left" ${sec.textAlign === 'left' ? 'selected' : ''}>Left</option>
              <option value="right" ${sec.textAlign === 'right' ? 'selected' : ''}>Right</option>
            </select>
          </div>
        </div>

        <div class="input-field" style="margin-top:1rem;">
          <label>Upload Logo / Image / QR Code</label>
          <input type="file" id="sec-input-image" accept="image/*">
          ${sec.imageDataUrl ? `<button id="btn-remove-sec-img" class="btn btn-ghost btn-sm" style="margin-top:0.5rem; color:#ef4444;">Remove Uploaded Image</button>` : ''}
        </div>
      </div>
    ` : ''}
  `;

  // Attach event listeners for dynamic section controls
  const chkEnable = document.getElementById('sec-chk-enable');
  if (chkEnable) {
    chkEnable.addEventListener('change', (e) => {
      sec.enabled = e.target.checked;
      renderSectionConfigPanel(side);
      cropEditor.updateSectionBanners(state.sections);
    });
  }

  const inputSize = document.getElementById('sec-input-size');
  if (inputSize) {
    inputSize.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value) || 10;
      if (side === 'top' || side === 'bottom') sec.height = val;
      else sec.width = val;
      cropEditor.updateSectionBanners(state.sections);
    });
  }

  const inputBgColor = document.getElementById('sec-input-bgcolor');
  if (inputBgColor) {
    inputBgColor.addEventListener('input', (e) => {
      sec.bgColor = e.target.value;
      cropEditor.updateSectionBanners(state.sections);
    });
  }

  const inputText = document.getElementById('sec-input-text');
  if (inputText) {
    inputText.addEventListener('input', (e) => {
      sec.text = e.target.value;
      cropEditor.updateSectionBanners(state.sections);
    });
  }

  const inputTextColor = document.getElementById('sec-input-textcolor');
  if (inputTextColor) {
    inputTextColor.addEventListener('input', (e) => {
      sec.textColor = e.target.value;
      cropEditor.updateSectionBanners(state.sections);
    });
  }

  const inputFontSize = document.getElementById('sec-input-fontsize');
  if (inputFontSize) {
    inputFontSize.addEventListener('input', (e) => {
      sec.fontSize = parseInt(e.target.value) || 12;
      cropEditor.updateSectionBanners(state.sections);
    });
  }

  const selectWeight = document.getElementById('sec-select-weight');
  if (selectWeight) {
    selectWeight.addEventListener('change', (e) => {
      sec.fontWeight = e.target.value;
      cropEditor.updateSectionBanners(state.sections);
    });
  }

  const selectAlign = document.getElementById('sec-select-align');
  if (selectAlign) {
    selectAlign.addEventListener('change', (e) => {
      sec.textAlign = e.target.value;
      cropEditor.updateSectionBanners(state.sections);
    });
  }

  const inputImg = document.getElementById('sec-input-image');
  if (inputImg) {
    inputImg.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        const reader = new FileReader();
        reader.onload = (evt) => {
          sec.imageDataUrl = evt.target.result;
          const imgObj = new Image();
          imgObj.onload = () => {
            sec.imageObj = imgObj;
            renderSectionConfigPanel(side);
            cropEditor.updateSectionBanners(state.sections);
          };
          imgObj.src = sec.imageDataUrl;
        };
        reader.readAsDataURL(e.target.files[0]);
      }
    });
  }

  const btnRemoveImg = document.getElementById('btn-remove-sec-img');
  if (btnRemoveImg) {
    btnRemoveImg.addEventListener('click', () => {
      sec.imageDataUrl = null;
      sec.imageObj = null;
      renderSectionConfigPanel(side);
      cropEditor.updateSectionBanners(state.sections);
    });
  }
}

function updateExportSummary() {
  const summaryEl = document.getElementById('export-summary-text');
  if (!summaryEl) return;
  const count = state.numPages;
  const layoutLabel = state.outputPreset === 'thermal-4x6' ? '4x6" Thermal Print' : 'A4 Multi-label';
  summaryEl.textContent = `Ready to export ${count} ${count === 1 ? 'page' : 'pages'} (${layoutLabel})`;
}

async function triggerPdfExport() {
  if (!state.pdfDocProxy) return;

  const btn = document.getElementById('btn-download-pdf');
  const originalText = btn.innerHTML;
  btn.innerHTML = `⏳ Exporting PDF...`;
  btn.disabled = true;

  try {
    const pagesConfig = {};
    for (let p = 1; p <= state.numPages; p++) {
      pagesConfig[p] = {
        crop: { ...state.crop },
        rotation: state.rotation
      };
    }

    const pdfBytes = await exportFinalPdf({
      pdfDocProxy: state.pdfDocProxy,
      pagesConfig: pagesConfig,
      outputPreset: state.outputPreset,
      dpi: parseInt(document.getElementById('select-dpi').value) || 300,
      sections: state.sections
    });

    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Cropped_Meesho_Labels_${Date.now()}.pdf`;
    link.click();

    if (window.confetti) {
      window.confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.8 }
      });
    }
  } catch (err) {
    console.error('Failed to export PDF:', err);
    alert('Error compiling final PDF. Please try again.');
  } finally {
    btn.innerHTML = originalText;
    btn.disabled = false;
  }
}

function triggerDirectPrint() {
  window.print();
}
