import React from 'react';
import { useSettings } from '../context/SettingsContext';
import { getLabelConfig } from '../utils/labelConfig';
import LabelRowPreview from './LabelRowPreview';
import { QrCode, Printer } from 'lucide-react';

export default function LiveBillPreview({
  visitDate,
  totalQuantity,
  lastBill,
  onPreviewAll
}) {
  const { settings } = useSettings();
  const cfg = getLabelConfig(settings);

  const isDraft = totalQuantity > 0;
  const showingGenerated = !isDraft && Boolean(lastBill?.tickets?.length);

  const dateCompact = (visitDate || new Date().toISOString().slice(0, 10)).replace(/-/g, '');

  const previewCodes = showingGenerated
    ? lastBill.tickets.map((t) => t.ticket_code)
    : Array.from({ length: totalQuantity }, (_, i) =>
        `T${dateCompact}${String(i + 1).padStart(6, '0')}`
      );

  const rows = [];
  for (let i = 0; i < previewCodes.length; i += cfg.columns) {
    const row = [];
    for (let c = 0; c < cfg.columns; c++) {
      row.push(previewCodes[i + c] || null);
    }
    rows.push(row);
  }

  const maxVisibleRows = 6;
  const visibleRows = rows.slice(0, maxVisibleRows);
  const hiddenRows = rows.length - visibleRows.length;

  const modeLabel =
    cfg.codePrintMode === 'QR'
      ? `QR ${cfg.effectiveQrSizeMm}×${cfg.effectiveQrSizeMm}mm`
      : cfg.codePrintMode === 'BOTH'
        ? `Barcode + QR ${cfg.effectiveQrSizeMm}×${cfg.effectiveQrSizeMm}mm`
        : 'Barcode only';

  return (
    <div className="bg-white rounded-2xl border border-temple-sandalwood-border shadow-md overflow-hidden">
      {/* Header Bar */}
      <div className="px-4 py-2.5 bg-amber-50/90 border-b border-temple-sandalwood-border flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <QrCode className="w-4 h-4 text-temple-maroon" />
          <span className="text-xs font-bold text-temple-maroon uppercase tracking-wider">
            {showingGenerated
              ? `Printed Labels (${cfg.widthMm}×${cfg.heightMm}mm)`
              : `Label Preview (${cfg.widthMm}×${cfg.heightMm}mm)`}
          </span>
        </div>
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
            showingGenerated
              ? 'bg-green-100 text-green-800 border border-green-300'
              : 'bg-amber-100 text-amber-900 border border-amber-300'
          }`}
        >
          {showingGenerated
            ? `${previewCodes.length} Printed`
            : totalQuantity > 0
              ? `${totalQuantity} ${totalQuantity === 1 ? 'Label' : 'Labels'} (${rows.length} ${rows.length === 1 ? 'Row' : 'Rows'})`
              : `${cfg.columns}-UP (${cfg.cellWidthMm}×${cfg.heightMm}mm)`}
        </span>
      </div>

      {/* Label Strip Preview */}
      <div className="p-4 bg-stone-100/80 space-y-2 overflow-x-auto">
        {visibleRows.length > 0 ? (
          <>
            <div className="text-[10px] text-center text-gray-500 font-medium">
              TVS LP46 Neo • {cfg.columns}-up ({cfg.cellWidthMm}×{cfg.heightMm}mm, {cfg.colGapMm}mm gap) • {modeLabel}
            </div>
            <div className="space-y-1.5">
              {visibleRows.map((rowCodes, idx) => (
                <LabelRowPreview
                  key={idx}
                  codes={rowCodes}
                  cfg={cfg}
                  scale={3.4}
                  isSample={!showingGenerated}
                />
              ))}
            </div>
            {hiddenRows > 0 && (
              <div className="text-center text-[11px] font-semibold text-temple-maroon pt-1">
                + {hiddenRows} more label {hiddenRows === 1 ? 'row' : 'rows'} ({previewCodes.length - maxVisibleRows * cfg.columns} labels)
              </div>
            )}
            {showingGenerated && onPreviewAll && (
              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={onPreviewAll}
                  className="inline-flex items-center space-x-1 text-[11px] font-bold text-temple-maroon hover:underline"
                >
                  <Printer className="w-3 h-3" />
                  <span>Open Full Print Preview</span>
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="max-w-[360px] mx-auto bg-white p-2 rounded-lg border border-dashed border-amber-300 text-center text-[11px] text-amber-800">
            Select General Darshan ticket count to preview {cfg.widthMm}×{cfg.heightMm}mm ({modeLabel})
          </div>
        )}
      </div>
    </div>
  );
}
