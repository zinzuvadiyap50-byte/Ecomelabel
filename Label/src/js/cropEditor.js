/**
 * Crop Editor Controller
 * Handles drag & resize box overlays, preset calculations, touch handles,
 * and live visual previews for added sections (Top, Bottom, Left, Right).
 */

export class CropEditor {
  constructor({ canvasContainer, overlayBox, onCropChange }) {
    this.container = canvasContainer;
    this.overlayBox = overlayBox;
    this.onCropChange = onCropChange;

    // Crop box coordinates in percentages (0 to 100)
    this.crop = { x: 5, y: 5, w: 90, h: 48 };

    this.isDragging = false;
    this.activeHandle = null;
    this.dragStart = { x: 0, y: 0 };
    this.cropStart = { x: 0, y: 0, w: 0, h: 0 };

    this.initEvents();
  }

  initEvents() {
    // Mouse & Touch events on Crop Overlay Box
    this.overlayBox.addEventListener('mousedown', (e) => this.onStart(e));
    this.overlayBox.addEventListener('touchstart', (e) => this.onStart(e), { passive: false });

    window.addEventListener('mousemove', (e) => this.onMove(e));
    window.addEventListener('touchmove', (e) => this.onMove(e), { passive: false });

    window.addEventListener('mouseup', () => this.onEnd());
    window.addEventListener('touchend', () => this.onEnd());
  }

  onStart(e) {
    e.preventDefault();
    this.isDragging = true;
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    this.dragStart = { x: clientX, y: clientY };
    this.cropStart = { ...this.crop };

    if (e.target.classList.contains('crop-box-handle')) {
      this.activeHandle = e.target.dataset.handle;
    } else {
      this.activeHandle = 'move';
    }
  }

  onMove(e) {
    if (!this.isDragging) return;
    if (e.touches) e.preventDefault();

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const rect = this.container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    // Delta movement in percentage of container size
    const deltaX = ((clientX - this.dragStart.x) / rect.width) * 100;
    const deltaY = ((clientY - this.dragStart.y) / rect.height) * 100;

    let newX = this.cropStart.x;
    let newY = this.cropStart.y;
    let newW = this.cropStart.w;
    let newH = this.cropStart.h;

    const minSize = 10; // Minimum 10% size

    switch (this.activeHandle) {
      case 'move':
        newX = Math.max(0, Math.min(100 - newW, this.cropStart.x + deltaX));
        newY = Math.max(0, Math.min(100 - newH, this.cropStart.y + deltaY));
        break;

      case 'tl':
        newX = Math.max(0, Math.min(this.cropStart.x + this.cropStart.w - minSize, this.cropStart.x + deltaX));
        newY = Math.max(0, Math.min(this.cropStart.y + this.cropStart.h - minSize, this.cropStart.y + deltaY));
        newW = this.cropStart.w - (newX - this.cropStart.x);
        newH = this.cropStart.h - (newY - this.cropStart.y);
        break;

      case 'tr':
        newY = Math.max(0, Math.min(this.cropStart.y + this.cropStart.h - minSize, this.cropStart.y + deltaY));
        newW = Math.max(minSize, Math.min(100 - this.cropStart.x, this.cropStart.w + deltaX));
        newH = this.cropStart.h - (newY - this.cropStart.y);
        break;

      case 'bl':
        newX = Math.max(0, Math.min(this.cropStart.x + this.cropStart.w - minSize, this.cropStart.x + deltaX));
        newW = this.cropStart.w - (newX - this.cropStart.x);
        newH = Math.max(minSize, Math.min(100 - this.cropStart.y, this.cropStart.h + deltaY));
        break;

      case 'br':
        newW = Math.max(minSize, Math.min(100 - this.cropStart.x, this.cropStart.w + deltaX));
        newH = Math.max(minSize, Math.min(100 - this.cropStart.y, this.cropStart.h + deltaY));
        break;

      case 'tm':
        newY = Math.max(0, Math.min(this.cropStart.y + this.cropStart.h - minSize, this.cropStart.y + deltaY));
        newH = this.cropStart.h - (newY - this.cropStart.y);
        break;

      case 'bm':
        newH = Math.max(minSize, Math.min(100 - this.cropStart.y, this.cropStart.h + deltaY));
        break;

      case 'lm':
        newX = Math.max(0, Math.min(this.cropStart.x + this.cropStart.w - minSize, this.cropStart.x + deltaX));
        newW = this.cropStart.w - (newX - this.cropStart.x);
        break;

      case 'rm':
        newW = Math.max(minSize, Math.min(100 - this.cropStart.x, this.cropStart.w + deltaX));
        break;
    }

    this.crop = {
      x: Math.round(newX * 10) / 10,
      y: Math.round(newY * 10) / 10,
      w: Math.round(newW * 10) / 10,
      h: Math.round(newH * 10) / 10
    };

    this.updateOverlayUI();
    if (this.onCropChange) this.onCropChange(this.crop);
  }

  onEnd() {
    if (this.isDragging) {
      this.isDragging = false;
      this.activeHandle = null;
    }
  }

  setCrop(newCrop) {
    this.crop = { ...newCrop };
    this.updateOverlayUI();
  }

  setPreset(presetKey) {
    switch (presetKey) {
      case 'meesho-4x6':
        // Standard top half Meesho label box (4x6 thermal format)
        this.setCrop({ x: 5, y: 5, w: 90, h: 48 });
        break;
      case 'meesho-split-invoice':
        // Bottom tax invoice region
        this.setCrop({ x: 5, y: 53, w: 90, h: 44 });
        break;
      case 'full-page':
        this.setCrop({ x: 0, y: 0, w: 100, h: 100 });
        break;
      case 'custom-drag':
      default:
        // Keep current box or default 80x80
        break;
    }
  }

  updateOverlayUI() {
    this.overlayBox.style.left = `${this.crop.x}%`;
    this.overlayBox.style.top = `${this.crop.y}%`;
    this.overlayBox.style.width = `${this.crop.w}%`;
    this.overlayBox.style.height = `${this.crop.h}%`;
  }

  /**
   * Update live visual preview of Top, Bottom, Left, and Right section banners
   */
  updateSectionBanners(sections) {
    const sides = ['top', 'bottom', 'left', 'right'];

    sides.forEach(side => {
      const bannerEl = document.getElementById(`banner-${side}`);
      const contentEl = document.getElementById(`content-${side}`);
      const sec = sections[side];

      if (!bannerEl || !contentEl) return;

      if (!sec || !sec.enabled) {
        bannerEl.classList.add('hidden');
        return;
      }

      bannerEl.classList.remove('hidden');
      bannerEl.style.backgroundColor = sec.bgColor || '#ffffff';
      
      // Set section height/width dimensions
      if (side === 'top' || side === 'bottom') {
        bannerEl.style.height = `${sec.height * 2.5}px`; // visual scaling
        bannerEl.style.width = '100%';
      } else {
        bannerEl.style.width = `${sec.width * 2.5}px`;
        bannerEl.style.height = '100%';
      }

      // Build inner HTML for Text and Image
      let html = '';
      if (sec.imageDataUrl) {
        html += `<img src="${sec.imageDataUrl}" class="section-img-preview" style="max-height:${(sec.imageScale || 0.8) * 100}%; align-self:center;" />`;
      }
      if (sec.text) {
        html += `<div class="section-text-container" style="color:${sec.textColor}; font-size:${sec.fontSize}px; font-weight:${sec.fontWeight}; text-align:${sec.textAlign}; flex:1;">${escapeHtml(sec.text)}</div>`;
      }

      contentEl.innerHTML = html;
    });
  }
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, function(m) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
  });
}
