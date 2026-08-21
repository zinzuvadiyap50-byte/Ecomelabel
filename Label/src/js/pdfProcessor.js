// PDF Processor Module relying on globally available PDF.js and PDFLib from CDN script tags

/**
 * Load PDF file from ArrayBuffer or File object
 * @param {ArrayBuffer|File} fileData 
 * @returns {Promise<any>}
 */
export async function loadPdfDocument(fileData) {
  const pdfjsLib = window.pdfjsLib;
  if (!pdfjsLib) {
    throw new Error('pdfjsLib library not loaded');
  }

  let arrayBuffer;
  if (fileData instanceof File) {
    arrayBuffer = await fileData.arrayBuffer();
  } else {
    arrayBuffer = fileData;
  }
  
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  return await loadingTask.promise;
}

/**
 * Render a single page of PDF onto a Canvas element
 * @param {any} pdfDoc 
 * @param {number} pageNum 
 * @param {HTMLCanvasElement} canvas 
 * @param {number} scale 
 * @param {number} rotation 
 */
export async function renderPageToCanvas(pdfDoc, pageNum, canvas, scale = 1.5, rotation = 0) {
  const page = await pdfDoc.getPage(pageNum);
  const viewport = page.getViewport({ scale: scale, rotation: rotation });

  const ctx = canvas.getContext('2d');
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  // Set explicit CSS display scaling so canvas and container match viewport nicely
  const maxDisplayW = Math.min(650, window.innerWidth - 420);
  const displayScale = maxDisplayW / viewport.width;
  const displayW = Math.round(viewport.width * displayScale);
  const displayH = Math.round(viewport.height * displayScale);

  canvas.style.width = `${displayW}px`;
  canvas.style.height = `${displayH}px`;

  const container = canvas.parentElement;
  if (container) {
    container.style.width = `${displayW}px`;
    container.style.height = `${displayH}px`;
  }

  const renderContext = {
    canvasContext: ctx,
    viewport: viewport
  };

  await page.render(renderContext).promise;
  return { viewport, width: viewport.width, height: viewport.height, displayW, displayH };
}

/**
 * Generate a realistic sample Meesho PDF Document (2 pages)
 * @returns {Promise<Uint8Array>} PDF bytes
 */
export async function generateSampleMeeshoPdf() {
  const PDFLib = window.PDFLib;
  if (!PDFLib) {
    throw new Error('PDFLib library not loaded');
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1240; // A4 at 150 DPI
  canvas.height = 1754;
  const ctx = canvas.getContext('2d');

  // Function to draw one Meesho Label Page
  function drawMeeshoPage(orderId, customerName, address, skuName, qty, city, pin) {
    // Fill background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Page Border
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);

    // ==========================================
    // TOP SECTION: SHIPPING LABEL (4x6 Area)
    // ==========================================
    const labelX = 60;
    const labelY = 60;
    const labelW = canvas.width - 120;
    const labelH = 800;

    // Label Border
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 3;
    ctx.strokeRect(labelX, labelY, labelW, labelH);

    // Header bar (Meesho Logo & Courier)
    ctx.fillStyle = '#F43397';
    ctx.fillRect(labelX, labelY, labelW, 80);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText('meesho', labelX + 20, labelY + 52);

    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('EXPRESS SHIPPING', labelX + labelW - 260, labelY + 52);

    // Barcode Mock Area
    const bcY = labelY + 110;
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`AWB: MSH${Math.floor(1000000000 + Math.random() * 9000000000)}`, labelX + 30, bcY + 30);

    // Draw Barcode lines
    let xOffset = labelX + 30;
    for (let i = 0; i < 48; i++) {
      const barW = (i % 3 === 0) ? 6 : 3;
      ctx.fillRect(xOffset, bcY + 45, barW, 90);
      xOffset += barW + ((i % 2 === 0) ? 4 : 2);
    }

    ctx.font = '16px monospace';
    ctx.fillText(`ORDER ID: ${orderId}`, labelX + 30, bcY + 160);

    // Divider
    ctx.beginPath();
    ctx.moveTo(labelX, labelY + 290);
    ctx.lineTo(labelX + labelW, labelY + 290);
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Customer Address Box (Left half)
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('SHIP TO / DELIVER TO:', labelX + 30, labelY + 330);

    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(customerName, labelX + 30, labelY + 368);

    ctx.font = '20px sans-serif';
    ctx.fillText(address, labelX + 30, labelY + 405);
    ctx.fillText(`${city}, PIN: ${pin}`, labelX + 30, labelY + 440);
    ctx.fillText('Phone: +91 98*** *****', labelX + 30, labelY + 475);

    // Routing Code / COD Box (Right half)
    ctx.strokeRect(labelX + labelW - 320, labelY + 310, 290, 200);
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(labelX + labelW - 320, labelY + 310, 290, 60);

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('PREPAID', labelX + labelW - 250, labelY + 350);

    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('DEL-04', labelX + labelW - 270, labelY + 450);

    // SKU Details Bar
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(labelX, labelY + 530, labelW, 140);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`PRODUCT / SKU: ${skuName}`, labelX + 20, labelY + 570);
    ctx.font = '20px sans-serif';
    ctx.fillText(`QTY: ${qty}  |  COLOR: Variant 1  |  SIZE: Free Size`, labelX + 20, labelY + 605);
    ctx.fillText(`SUPPLIER: Royal Fashion Trends Pvt Ltd`, labelX + 20, labelY + 640);

    // Return Address (Bottom of label)
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#4b5563';
    ctx.fillText('RETURN ADDRESS: Warehouse 4B, Industrial Estate, Bhiwandi, MH - 421302', labelX + 20, labelY + 740);

    // ==========================================
    // BOTTOM SECTION: TAX INVOICE & PACKING SLIP
    // ==========================================
    const invY = 920;
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.strokeRect(labelX, invY, labelW, 750);

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('TAX INVOICE / PACKING SLIP', labelX + 30, invY + 50);

    ctx.font = '18px sans-serif';
    ctx.fillText(`Invoice No: MSH-INV-${Math.floor(100000 + Math.random() * 900000)}`, labelX + 30, invY + 90);
    ctx.fillText(`Date: ${new Date().toLocaleDateString('en-IN')}`, labelX + 30, invY + 120);

    // Table Header
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(labelX + 20, invY + 150, labelW - 40, 50);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Item Description', labelX + 40, invY + 182);
    ctx.fillText('Qty', labelX + 600, invY + 182);
    ctx.fillText('Price', labelX + 750, invY + 182);
    ctx.fillText('Total', labelX + 900, invY + 182);

    // Table Row
    ctx.font = '18px sans-serif';
    ctx.fillText(skuName, labelX + 40, invY + 235);
    ctx.fillText(`${qty}`, labelX + 610, invY + 235);
    ctx.fillText('₹ 399.00', labelX + 750, invY + 235);
    ctx.fillText(`₹ ${399 * qty}.00`, labelX + 900, invY + 235);

    // Total Amount
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`Grand Total: ₹ ${399 * qty}.00`, labelX + 700, invY + 340);

    ctx.font = 'italic 16px sans-serif';
    ctx.fillText('Thank you for shopping on Meesho! This is a computer generated tax invoice.', labelX + 40, invY + 680);
  }

  // Draw Page 1
  drawMeeshoPage('18472910482', 'Aarav Sharma', 'House No 42, Green Park Main, Near Axis Bank', 'Designer Printed Kurti Set', 1, 'New Delhi', '110016');
  const page1DataUrl = canvas.toDataURL('image/jpeg', 0.95);

  // Draw Page 2
  drawMeeshoPage('18472910499', 'Priya Patel', 'Flat 302, Sai Residency, Station Road', 'Cotton Casual Bedsheet Double', 2, 'Ahmedabad', '380009');
  const page2DataUrl = canvas.toDataURL('image/jpeg', 0.95);

  // Create PDF using PDFLib
  const pdfDoc = await PDFLib.PDFDocument.create();
  
  const img1 = await pdfDoc.embedJpg(page1DataUrl);
  const page1 = pdfDoc.addPage([1240, 1754]);
  page1.drawImage(img1, { x: 0, y: 0, width: 1240, height: 1754 });

  const img2 = await pdfDoc.embedJpg(page2DataUrl);
  const page2 = pdfDoc.addPage([1240, 1754]);
  page2.drawImage(img2, { x: 0, y: 0, width: 1240, height: 1754 });

  return await pdfDoc.save();
}

/**
 * Generate output PDF with cropped labels and added Top/Bottom/Left/Right sections
 */
export async function exportFinalPdf({ pdfDocProxy, pagesConfig, outputPreset, dpi = 300, sections }) {
  const PDFLib = window.PDFLib;
  const pdfDoc = await PDFLib.PDFDocument.create();
  const numPages = pdfDocProxy.numPages;

  const dpm = dpi / 25.4; // dots per mm

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const pageConfig = pagesConfig[pageNum] || pagesConfig[1];
    
    // Render high resolution source canvas
    const tempCanvas = document.createElement('canvas');
    const scale = dpi / 72; // scale factor from PDF 72pt base
    await renderPageToCanvas(pdfDocProxy, pageNum, tempCanvas, scale, pageConfig.rotation || 0);

    const sourceW = tempCanvas.width;
    const sourceH = tempCanvas.height;

    // Crop box coordinates in pixels
    const cropX = (pageConfig.crop.x / 100) * sourceW;
    const cropY = (pageConfig.crop.y / 100) * sourceH;
    const cropW = (pageConfig.crop.w / 100) * sourceW;
    const cropH = (pageConfig.crop.h / 100) * sourceH;

    // Measure section sizes in pixels
    const topH = sections.top.enabled ? sections.top.height * dpm : 0;
    const bottomH = sections.bottom.enabled ? sections.bottom.height * dpm : 0;
    const leftW = sections.left.enabled ? sections.left.width * dpm : 0;
    const rightW = sections.right.enabled ? sections.right.width * dpm : 0;

    // Total compiled sheet dimensions
    const finalSheetW = leftW + cropW + rightW;
    const finalSheetH = topH + cropH + bottomH;

    // Create stitched canvas for single compiled label
    const stitchedCanvas = document.createElement('canvas');
    stitchedCanvas.width = Math.round(finalSheetW);
    stitchedCanvas.height = Math.round(finalSheetH);
    const ctx = stitchedCanvas.getContext('2d');

    // Fill background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, stitchedCanvas.width, stitchedCanvas.height);

    // Draw Cropped PDF Region
    ctx.drawImage(
      tempCanvas,
      cropX, cropY, cropW, cropH,
      leftW, topH, cropW, cropH
    );

    // Function to render custom text & image into section banner
    const drawSectionContent = (side, x, y, width, height) => {
      const sec = sections[side];
      if (!sec || !sec.enabled) return;

      // Section Background
      ctx.fillStyle = sec.bgColor || '#ffffff';
      ctx.fillRect(x, y, width, height);

      // Section Border
      if (sec.border) {
        ctx.strokeStyle = '#cccccc';
        ctx.lineWidth = Math.max(1, Math.round(dpm));
        ctx.setLineDash([8, 8]);
        ctx.strokeRect(x, y, width, height);
        ctx.setLineDash([]);
      }

      // Draw Section Text
      if (sec.text && sec.text.trim().length > 0) {
        ctx.fillStyle = sec.textColor || '#000000';
        const fontSizePx = (sec.fontSize || 14) * (dpi / 72);
        ctx.font = `${sec.fontWeight === 'bold' ? 'bold' : 'normal'} ${fontSizePx}px sans-serif`;
        ctx.textAlign = sec.textAlign || 'center';

        const lines = sec.text.split('\n');
        const lineHeight = fontSizePx * 1.3;
        const totalTextHeight = lines.length * lineHeight;
        let startY = y + (height - totalTextHeight) / 2 + fontSizePx * 0.8;

        let textX = x + width / 2;
        if (sec.textAlign === 'left') textX = x + 20 * dpm;
        if (sec.textAlign === 'right') textX = x + width - 20 * dpm;

        lines.forEach(line => {
          ctx.fillText(line, textX, startY);
          startY += lineHeight;
        });
      }

      // Draw Uploaded Image (Logo / QR Code)
      if (sec.imageDataUrl && sec.imageObj) {
        const img = sec.imageObj;
        const maxImgH = height * (sec.imageScale || 0.8);
        const maxImgW = width * (sec.imageScale || 0.8);

        let imgW = img.width;
        let imgH = img.height;
        const aspect = imgW / imgH;

        if (imgW > maxImgW) {
          imgW = maxImgW;
          imgH = imgW / aspect;
        }
        if (imgH > maxImgH) {
          imgH = maxImgH;
          imgW = imgH * aspect;
        }

        let imgX = x + (width - imgW) / 2;
        let imgY = y + (height - imgH) / 2;

        if (sec.imageAlign === 'left') imgX = x + 10 * dpm;
        if (sec.imageAlign === 'right') imgX = x + width - imgW - 10 * dpm;

        ctx.drawImage(img, imgX, imgY, imgW, imgH);
      }
    };

    // Draw top, bottom, left, right sections
    drawSectionContent('top', 0, 0, finalSheetW, topH);
    drawSectionContent('bottom', 0, topH + cropH, finalSheetW, bottomH);
    drawSectionContent('left', 0, topH, leftW, cropH);
    drawSectionContent('right', leftW + cropW, topH, rightW, cropH);

    // Convert stitched label canvas to Image & Embed in PDFLib PDF Page
    const imgDataUrl = stitchedCanvas.toDataURL('image/jpeg', 0.95);
    const embeddedImg = await pdfDoc.embedJpg(imgDataUrl);

    // Determine output layout page size (72 pt base)
    if (outputPreset === 'thermal-4x6') {
      // Standard 4x6 thermal roll page (288 x 432 pt)
      const labelPage = pdfDoc.addPage([288, 432]);
      labelPage.drawImage(embeddedImg, { x: 0, y: 0, width: 288, height: 432 });
    } else {
      // A4 Page (595.28 x 841.89 pt)
      const a4Page = pdfDoc.addPage([595.28, 841.89]);

      if (outputPreset === 'a4-2x2') {
        // Fits 4 labels on 1 A4 page (2x2 grid)
        const cellW = 595.28 / 2;
        const cellH = 841.89 / 2;
        a4Page.drawImage(embeddedImg, { x: 10, y: cellH + 10, width: cellW - 20, height: cellH - 20 });
      } else {
        // Centered single label on A4
        const targetW = 400;
        const targetH = (finalSheetH / finalSheetW) * targetW;
        const xPos = (595.28 - targetW) / 2;
        const yPos = (841.89 - targetH) / 2;
        a4Page.drawImage(embeddedImg, { x: xPos, y: yPos, width: targetW, height: Math.min(targetH, 800) });
      }
    }
  }

  return await pdfDoc.save();
}
