import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import { getLabelConfig } from './labelConfig';

const PRINTER_DPI = 203;
const DOT_TO_MM = 25.4 / PRINTER_DPI;

/**
 * Generates an exact 203-DPI 1-bit monochrome (pure #000/#fff) PNG barcode
 * snapped to integer printer dots with proper Code128 left/right quiet zones.
 */
export function createBarcodeRenderData(ticketCode, cfg, overrideMaxCellWidthMm = null) {
  const encoded = {};
  try {
    JsBarcode(encoded, ticketCode, {
      format: 'CODE128',
      displayValue: false
    });
  } catch (err) {
    console.error('JsBarcode encoding error:', err);
    return { dataUrl: '', widthMm: 0, heightMm: cfg.barcodeHeightMm };
  }

  const binary = encoded.encodings?.[0]?.data || '';
  if (!binary) {
    return { dataUrl: '', widthMm: 0, heightMm: cfg.barcodeHeightMm };
  }

  const cellWidth = overrideMaxCellWidthMm ?? cfg.cellWidthMm;
  const minQuietZoneMm = cellWidth >= 18 ? 2.5 : 1.5;
  const maxBarcodeWidthMm = Math.max(8, cellWidth - minQuietZoneMm * 2);
  const maxBarcodeDots = Math.floor(maxBarcodeWidthMm / DOT_TO_MM);
  const maxFitDots = Math.max(1, Math.floor(maxBarcodeDots / binary.length));
  const desiredDots = Math.max(1, Math.round(cfg.barWidth));
  const dotsPerModule = Math.min(desiredDots, maxFitDots);

  const barDotsWidth = binary.length * dotsPerModule;
  const heightDots = Math.max(16, Math.round(cfg.barcodeHeightMm / DOT_TO_MM));
  const renderWidthMm = Number((barDotsWidth * DOT_TO_MM).toFixed(2));

  const canvas = document.createElement('canvas');
  canvas.width = barDotsWidth;
  canvas.height = heightDots;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#000000';
  let runStart = -1;
  for (let i = 0; i <= binary.length; i++) {
    if (i < binary.length && binary[i] === '1') {
      if (runStart === -1) runStart = i;
    } else if (runStart !== -1) {
      ctx.fillRect(runStart * dotsPerModule, 0, (i - runStart) * dotsPerModule, heightDots);
      runStart = -1;
    }
  }

  return {
    dataUrl: canvas.toDataURL('image/png'),
    widthMm: renderWidthMm,
    heightMm: cfg.barcodeHeightMm,
    dotsPerModule,
    moduleCount: binary.length
  };
}

/**
 * Generates an exact 203-DPI 1-bit monochrome PNG QR code sized to cfg.effectiveQrSizeMm
 * (default 20mm x 20mm) with crisp integer-dot modules and 1-module white quiet border.
 */
export function createQrRenderData(ticketCode, cfg) {
  let qr;
  try {
    qr = QRCode.create(ticketCode, { errorCorrectionLevel: 'M' });
  } catch (err) {
    console.error('QRCode encoding error:', err);
    return { dataUrl: '', sizeMm: 0 };
  }

  const size = qr.modules.size;
  const quietModules = 1;
  const totalModules = size + quietModules * 2;
  const targetMm = cfg.effectiveQrSizeMm || 20;
  const targetDots = Math.max(totalModules * 2, Math.round(targetMm / DOT_TO_MM));
  const dotsPerModule = Math.max(2, Math.floor(targetDots / totalModules));
  const canvasPx = totalModules * dotsPerModule;

  const canvas = document.createElement('canvas');
  canvas.width = canvasPx;
  canvas.height = canvasPx;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvasPx, canvasPx);

  ctx.fillStyle = '#000000';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (qr.modules.get(r, c)) {
        ctx.fillRect(
          (c + quietModules) * dotsPerModule,
          (r + quietModules) * dotsPerModule,
          dotsPerModule,
          dotsPerModule
        );
      }
    }
  }

  return {
    dataUrl: canvas.toDataURL('image/png'),
    sizeMm: targetMm,
    dotsPerModule,
    moduleCount: size
  };
}

export function createBarcodeSvgHtml(ticketCode, cfg) {
  const { dataUrl, widthMm, heightMm } = createBarcodeRenderData(ticketCode, cfg);
  if (!dataUrl) return '';
  return `<img src="${dataUrl}" alt="${ticketCode}" style="width:${widthMm}mm;height:${heightMm}mm;image-rendering:pixelated;display:block;margin:0 auto;" />`;
}

function createCodeCellHtml(ticketCode, cfg) {
  if (cfg.codePrintMode === 'QR') {
    const qr = createQrRenderData(ticketCode, cfg);
    const qrHtml = qr.dataUrl
      ? `<img src="${qr.dataUrl}" alt="${ticketCode}" style="width:${qr.sizeMm}mm;height:${qr.sizeMm}mm;image-rendering:pixelated;display:block;margin:0 auto;" />`
      : '';
    return `
      <div class="qr-wrap">${qrHtml}</div>
      ${cfg.showCode ? `<div class="ticket-code">${ticketCode}</div>` : ''}
    `;
  }

  if (cfg.codePrintMode === 'BOTH') {
    const qr = createQrRenderData(ticketCode, cfg);
    const barcodeMaxCellW = cfg.canStackBoth
      ? cfg.cellWidthMm
      : Math.max(12, Number((cfg.cellWidthMm - qr.sizeMm - 1.5).toFixed(2)));
    const bc = createBarcodeRenderData(ticketCode, cfg, barcodeMaxCellW);
    const bcHtml = bc.dataUrl
      ? `<img src="${bc.dataUrl}" alt="${ticketCode}" style="width:${bc.widthMm}mm;height:${bc.heightMm}mm;image-rendering:pixelated;display:block;" />`
      : '';
    const qrHtml = qr.dataUrl
      ? `<img src="${qr.dataUrl}" alt="${ticketCode}" style="width:${qr.sizeMm}mm;height:${qr.sizeMm}mm;image-rendering:pixelated;display:block;" />`
      : '';

    return `
      <div class="both-wrap ${cfg.canStackBoth ? 'both-stacked' : 'both-row'}">
        <div class="both-barcode-col">
          ${bcHtml}
          ${!cfg.canStackBoth && cfg.showCode ? `<div class="ticket-code">${ticketCode}</div>` : ''}
        </div>
        <div class="both-qr-col">${qrHtml}</div>
      </div>
      ${cfg.canStackBoth && cfg.showCode ? `<div class="ticket-code">${ticketCode}</div>` : ''}
    `;
  }

  // Default BARCODE mode (preserved exactly as before)
  const barcodeHtml = createBarcodeSvgHtml(ticketCode, cfg);
  return `
    <div class="barcode-wrap">${barcodeHtml}</div>
    ${cfg.showCode ? `<div class="ticket-code">${ticketCode}</div>` : ''}
  `;
}

/**
 * Generates HTML for N-up (1, 2, or 3 columns) Barcode / QR / Both labels for TVS LP46 Neo.
 */
export function generateTicketBatchHtml(tickets, settings = {}) {
  const cfg = getLabelConfig(settings);
  const list = Array.isArray(tickets) ? tickets : [tickets].filter(Boolean);

  const rows = [];
  for (let i = 0; i < list.length; i += cfg.columns) {
    const row = [];
    for (let c = 0; c < cfg.columns; c++) {
      row.push(list[i + c] || null);
    }
    rows.push(row);
  }

  const codeFontByHeight = cfg.heightMm <= 12 ? 6.0 : cfg.heightMm <= 18 ? 6.8 : cfg.heightMm <= 26 ? 8 : 9.5;
  const maxFontByWidth = cfg.cellWidthMm <= 22 ? 5.6 : cfg.cellWidthMm <= 28 ? 6.8 : 9.5;
  const codeFontPt = Math.min(codeFontByHeight, maxFontByWidth);
  const textMarginTopMm = cfg.heightMm <= 12 ? 0.25 : 0.45;

  const renderCell = (ticket) => {
    if (!ticket) {
      return '<div class="label-cell empty"></div>';
    }
    return `<div class="label-cell">${createCodeCellHtml(ticket.ticket_code, cfg)}</div>`;
  };

  const rowsHtml = rows
    .map((rowTickets, idx) => `
      <div class="label-row ${idx < rows.length - 1 ? 'page-break' : ''}">
        <div class="label-row-inner">
          ${rowTickets.map(renderCell).join('')}
        </div>
      </div>
    `)
    .join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Barcodes (${list.length})</title>
      <style>
        @page {
          size: ${cfg.widthMm}mm ${cfg.heightMm}mm;
          margin: 0;
        }
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        html, body {
          width: ${cfg.widthMm}mm;
          background: #fff;
          color: #000;
          font-family: 'Consolas', 'Courier New', monospace;
        }
        @media print {
          html, body {
            width: ${cfg.widthMm}mm !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
        .label-row {
          width: ${cfg.widthMm}mm;
          height: ${cfg.heightMm}mm;
          overflow: hidden;
          position: relative;
        }
        .label-row-inner {
          width: ${cfg.widthMm}mm;
          height: ${cfg.heightMm}mm;
          padding-left: ${cfg.outerMarginMm}mm;
          padding-right: ${cfg.outerMarginMm}mm;
          transform: translate(${cfg.leftOffsetMm}mm, ${cfg.topOffsetMm}mm);
          display: flex;
          flex-direction: row;
          align-items: center;
          justify-content: flex-start;
          gap: ${cfg.colGapMm}mm;
        }
        .page-break {
          page-break-after: always;
          break-after: page;
        }
        .label-cell {
          width: ${cfg.cellWidthMm}mm;
          min-width: ${cfg.cellWidthMm}mm;
          max-width: ${cfg.cellWidthMm}mm;
          height: ${cfg.heightMm}mm;
          padding: 0.2mm 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        .barcode-wrap {
          width: 100%;
          height: ${cfg.barcodeHeightMm}mm;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .qr-wrap {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .both-wrap {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 1.2mm;
        }
        .both-row {
          flex-direction: row;
        }
        .both-stacked {
          flex-direction: column;
        }
        .both-barcode-col {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }
        .both-qr-col {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .ticket-code {
          font-size: ${codeFontPt}pt;
          font-weight: bold;
          letter-spacing: 0.3px;
          line-height: 1;
          margin-top: ${textMarginTopMm}mm;
          text-align: center;
          white-space: nowrap;
        }
      </style>
    </head>
    <body>
      ${rowsHtml}
    </body>
    </html>
  `;
}

export function generateTicketHtml(ticket, settings = {}) {
  return generateTicketBatchHtml([ticket], settings);
}

async function sendHtmlToPrinter(htmlContent, settings) {
  const cfg = getLabelConfig(settings);

  // Check if running in Electron environment
  if (window.electronAPI && typeof window.electronAPI.printTicketHtml === 'function') {
    try {
      const printer = settings?.selected_printer || '';
      return await window.electronAPI.printTicketHtml(htmlContent, printer, {
        pageSize: cfg.pageSizeMicrons
      });
    } catch (e) {
      console.warn('Electron silent print failed, falling back to iframe print:', e);
    }
  }

  // Browser fallback using hidden iframe
  return new Promise((resolve) => {
    let iframe = document.getElementById('ticket-print-iframe');
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = 'ticket-print-iframe';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0px';
      iframe.style.height = '0px';
      iframe.style.border = 'none';
      document.body.appendChild(iframe);
    }

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(htmlContent);
    doc.close();

    iframe.contentWindow.focus();
    setTimeout(() => {
      try {
        iframe.contentWindow.print();
      } catch (err) {
        console.error('Iframe print error:', err);
      }
      resolve({ success: true });
    }, 250);
  });
}

/**
 * Print a batch of tickets according to configured label dimensions & columns
 */
export async function printTicketBatch(tickets, settings = {}) {
  if (!tickets || tickets.length === 0) return { success: false };
  const htmlContent = generateTicketBatchHtml(tickets, settings);
  return sendHtmlToPrinter(htmlContent, settings);
}

/**
 * Print single ticket (or list) using configured label dimensions
 */
export async function printTicket(ticket, settings = {}) {
  return printTicketBatch(Array.isArray(ticket) ? ticket : [ticket], settings);
}
