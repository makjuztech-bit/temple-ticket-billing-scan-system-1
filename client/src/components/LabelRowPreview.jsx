import React, { useMemo } from 'react';
import { createBarcodeRenderData, createQrRenderData } from '../utils/printTicket';

/**
 * Renders a proportional mm-accurate preview of one label row matching
 * the exact HTML/CSS geometry and 203-DPI Barcode / QR sizes sent to the printer.
 */
export default function LabelRowPreview({ codes, cfg, scale = 3.4, isSample = false }) {
  const rowWidthPx = cfg.widthMm * scale;
  const rowHeightPx = cfg.heightMm * scale;
  const cellWidthPx = cfg.cellWidthMm * scale;
  const colGapPx = cfg.colGapMm * scale;
  const outerMarginPx = cfg.outerMarginMm * scale;
  const leftOffsetPx = cfg.leftOffsetMm * scale;
  const topOffsetPx = cfg.topOffsetMm * scale;
  const barcodeHeightPx = cfg.barcodeHeightMm * scale;
  const codeFontByHeight = cfg.heightMm <= 12 ? 6.0 : cfg.heightMm <= 18 ? 6.8 : cfg.heightMm <= 26 ? 8 : 9.5;
  const maxFontByWidth = cfg.cellWidthMm <= 22 ? 5.6 : cfg.cellWidthMm <= 28 ? 6.8 : 9.5;
  const codeFontPx = Math.min(codeFontByHeight, maxFontByWidth) * (scale / 2.83);

  const cellItems = useMemo(() => {
    return codes.map((code) => {
      if (!code) return null;
      if (cfg.codePrintMode === 'QR') {
        return { mode: 'QR', qr: createQrRenderData(code, cfg) };
      }
      if (cfg.codePrintMode === 'BOTH') {
        const qr = createQrRenderData(code, cfg);
        const barcodeMaxCellW = cfg.canStackBoth
          ? cfg.cellWidthMm
          : Math.max(12, Number((cfg.cellWidthMm - qr.sizeMm - 1.5).toFixed(2)));
        return {
          mode: 'BOTH',
          qr,
          barcode: createBarcodeRenderData(code, cfg, barcodeMaxCellW)
        };
      }
      return { mode: 'BARCODE', barcode: createBarcodeRenderData(code, cfg) };
    });
  }, [codes, cfg]);

  return (
    <div
      style={{
        width: `${rowWidthPx}px`,
        height: `${rowHeightPx}px`,
        overflow: 'hidden',
        position: 'relative'
      }}
      className="bg-white border border-gray-300 rounded shadow-sm mx-auto"
    >
      <div
        style={{
          width: `${rowWidthPx}px`,
          height: `${rowHeightPx}px`,
          paddingLeft: `${outerMarginPx}px`,
          paddingRight: `${outerMarginPx}px`,
          transform: `translate(${leftOffsetPx}px, ${topOffsetPx}px)`,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-start',
          gap: `${colGapPx}px`
        }}
      >
        {codes.map((code, idx) => {
          const item = cellItems[idx];
          if (!code || !item) {
            return (
              <div
                key={idx}
                style={{
                  width: `${cellWidthPx}px`,
                  minWidth: `${cellWidthPx}px`,
                  maxWidth: `${cellWidthPx}px`,
                  height: `${rowHeightPx}px`
                }}
                className="border border-dashed border-gray-200 bg-gray-50/70 flex items-center justify-center text-[9px] text-gray-400"
              >
                Blank
              </div>
            );
          }

          const codeLabel = cfg.showCode ? (
            <div
              style={{
                fontSize: `${codeFontPx}px`,
                lineHeight: 1,
                marginTop: `${(cfg.heightMm <= 12 ? 0.25 : 0.45) * scale}px`
              }}
              className="font-mono font-bold tracking-wide text-gray-900 text-center whitespace-nowrap"
            >
              {code}
            </div>
          ) : null;

          return (
            <div
              key={idx}
              style={{
                width: `${cellWidthPx}px`,
                minWidth: `${cellWidthPx}px`,
                maxWidth: `${cellWidthPx}px`,
                height: `${rowHeightPx}px`,
                padding: `${0.2 * scale}px 0`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden'
              }}
              className={isSample ? 'bg-amber-50/40' : ''}
            >
              {item.mode === 'QR' && (
                <>
                  {item.qr?.dataUrl && (
                    <img
                      src={item.qr.dataUrl}
                      alt={code}
                      style={{
                        width: `${item.qr.sizeMm * scale}px`,
                        height: `${item.qr.sizeMm * scale}px`,
                        imageRendering: 'pixelated',
                        display: 'block'
                      }}
                    />
                  )}
                  {codeLabel}
                </>
              )}

              {item.mode === 'BOTH' && (
                <>
                  <div
                    style={{
                      width: '100%',
                      display: 'flex',
                      flexDirection: cfg.canStackBoth ? 'column' : 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: `${1.2 * scale}px`
                    }}
                  >
                    <div className="flex flex-col items-center justify-center">
                      {item.barcode?.dataUrl && (
                        <img
                          src={item.barcode.dataUrl}
                          alt={code}
                          style={{
                            width: `${item.barcode.widthMm * scale}px`,
                            height: `${item.barcode.heightMm * scale}px`,
                            imageRendering: 'pixelated',
                            display: 'block'
                          }}
                        />
                      )}
                      {!cfg.canStackBoth && codeLabel}
                    </div>
                    {item.qr?.dataUrl && (
                      <img
                        src={item.qr.dataUrl}
                        alt={code}
                        style={{
                          width: `${item.qr.sizeMm * scale}px`,
                          height: `${item.qr.sizeMm * scale}px`,
                          imageRendering: 'pixelated',
                          display: 'block',
                          flexShrink: 0
                        }}
                      />
                    )}
                  </div>
                  {cfg.canStackBoth && codeLabel}
                </>
              )}

              {item.mode === 'BARCODE' && (
                <>
                  <div
                    style={{
                      width: '100%',
                      height: `${barcodeHeightPx}px`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    {item.barcode?.dataUrl && (
                      <img
                        src={item.barcode.dataUrl}
                        alt={code}
                        style={{
                          width: `${item.barcode.widthMm * scale}px`,
                          height: `${item.barcode.heightMm * scale}px`,
                          imageRendering: 'pixelated',
                          display: 'block'
                        }}
                      />
                    )}
                  </div>
                  {codeLabel}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
