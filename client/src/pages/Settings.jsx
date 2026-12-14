import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { printTicketBatch } from '../utils/printTicket';
import { LABEL_PRESETS, getLabelConfig } from '../utils/labelConfig';
import LabelRowPreview from '../components/LabelRowPreview';
import {
  Printer,
  Building,
  Save,
  CheckCircle2,
  AlertCircle,
  Ruler,
  AlertTriangle
} from 'lucide-react';

export default function Settings() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const { settings, setSettings, printers, updateSettingLocal } = useSettings();

  const [formData, setFormData] = useState({ ...settings });
  const [statusMsg, setStatusMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFormData((prev) => ({ ...prev, ...settings }));
  }, [settings]);

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handlePresetChange = (presetId) => {
    const preset = LABEL_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    if (presetId === 'custom') {
      handleChange('label_preset', 'custom');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      label_preset: preset.id,
      label_width_mm: String(preset.widthMm),
      label_height_mm: String(preset.heightMm),
      label_columns: String(preset.columns),
      label_col_gap_mm: String(preset.colGapMm),
      label_outer_margin_mm: String(preset.outerMarginMm ?? 0),
      barcode_height_mm: String(preset.barcodeHeightMm),
      barcode_bar_width: String(preset.barWidth),
      label_top_offset_mm: String(preset.topOffsetMm ?? 0),
      label_left_offset_mm: String(preset.leftOffsetMm ?? 0),
      show_ticket_code: String(preset.showCode),
      code_print_mode: preset.codePrintMode || 'BARCODE',
      qr_size_mm: String(preset.qrSizeMm ?? 20)
    }));
  };

  const handleCustomFieldChange = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      label_preset: 'custom',
      [key]: value
    }));
  };

  const labelCfg = getLabelConfig(formData);
  const sampleCodes = Array.from({ length: labelCfg.columns }, (_, i) => `T2026120900000${i + 1}`);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);

    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const d = await res.json();
      if (!res.ok) throw new Error(d.message || 'Failed to save settings');

      setSettings(formData);
      updateSettingLocal('selected_printer', formData.selected_printer || '');
      setStatusMsg({ type: 'success', text: t('common.success') + ': Settings & label size saved successfully' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleTestPrint = async () => {
    const testTickets = Array.from({ length: labelCfg.columns }, (_, i) => ({
      ticket_code: `T2026120999999${i + 1}`
    }));
    await printTicketBatch(testTickets, formData);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 select-none space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-temple-maroon">{t('settings.title')}</h2>
          <p className="text-xs text-gray-500">Configure TVS LP46 Neo label size, barcode &amp; QR layout, printer, and gate parameters</p>
        </div>
        <button
          type="button"
          onClick={handleTestPrint}
          className="flex items-center justify-center space-x-1.5 px-4 py-2 bg-temple-saffron hover:bg-temple-saffron-dark text-white rounded-lg text-xs font-bold shadow-sm transition"
        >
          <Printer className="w-4 h-4" />
          <span>{t('settings.test_print')} ({labelCfg.widthMm}×{labelCfg.heightMm}mm)</span>
        </button>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-xl flex items-center space-x-2 text-xs font-semibold ${
            statusMsg.type === 'success'
              ? 'bg-green-50 border border-green-200 text-green-800'
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-green-600" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* TVS LP46 Neo Label Size Customization */}
        <div className="bg-white p-6 rounded-2xl border-2 border-temple-sandalwood-border shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
            <div>
              <h3 className="font-bold text-sm text-temple-maroon flex items-center space-x-2">
                <Ruler className="w-4 h-4 text-temple-saffron" />
                <span>TVS LP46 Neo Label Size Customization</span>
              </h3>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Supports 19–108mm print width (203 DPI), Code128 Barcode, 20×20mm QR Code (customizable), or Both
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 self-start">
              Each Pad: {labelCfg.cellWidthMm} × {labelCfg.heightMm} mm ({labelCfg.columns}-up • {labelCfg.codePrintMode})
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Controls */}
            <div className="lg:col-span-7 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Label Roll Preset</label>
                  <select
                    value={labelCfg.preset}
                    onChange={(e) => handlePresetChange(e.target.value)}
                    className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron bg-white font-semibold"
                  >
                    {LABEL_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Print Code Type</label>
                  <select
                    value={labelCfg.codePrintMode}
                    onChange={(e) => handleCustomFieldChange('code_print_mode', e.target.value)}
                    className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron bg-white font-semibold"
                  >
                    <option value="BARCODE">Barcode Only (Code128)</option>
                    <option value="QR">QR Code Only (Default 20×20mm)</option>
                    <option value="BOTH">Both (Barcode + QR Code)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Row Width (mm)</label>
                  <input
                    type="number"
                    min="19"
                    max="108"
                    step="0.5"
                    value={formData.label_width_mm ?? labelCfg.widthMm}
                    onChange={(e) => handleCustomFieldChange('label_width_mm', e.target.value)}
                    className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Label Height (mm)</label>
                  <input
                    type="number"
                    min="10"
                    max="150"
                    step="0.5"
                    value={formData.label_height_mm ?? labelCfg.heightMm}
                    onChange={(e) => handleCustomFieldChange('label_height_mm', e.target.value)}
                    className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Labels / Row</label>
                  <select
                    value={String(formData.label_columns ?? labelCfg.columns)}
                    onChange={(e) => handleCustomFieldChange('label_columns', e.target.value)}
                    className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron bg-white"
                  >
                    <option value="1">1 (Single)</option>
                    <option value="2">2 (Double)</option>
                    <option value="3">3 (Triple)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Center Gap (mm)</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="0.5"
                    disabled={labelCfg.columns === 1}
                    value={formData.label_col_gap_mm ?? labelCfg.colGapMm}
                    onChange={(e) => handleCustomFieldChange('label_col_gap_mm', e.target.value)}
                    className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Outer Margin (mm)</label>
                  <input
                    type="number"
                    min="0"
                    max="15"
                    step="0.5"
                    value={formData.label_outer_margin_mm ?? labelCfg.outerMarginMm}
                    onChange={(e) => handleCustomFieldChange('label_outer_margin_mm', e.target.value)}
                    className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Barcode Ht (mm)</label>
                  <input
                    type="number"
                    min="4"
                    max="50"
                    step="0.5"
                    disabled={labelCfg.codePrintMode === 'QR'}
                    value={formData.barcode_height_mm ?? labelCfg.barcodeHeightMm}
                    onChange={(e) => handleCustomFieldChange('barcode_height_mm', e.target.value)}
                    className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Bar Thickness</label>
                  <input
                    type="number"
                    min="0.6"
                    max="3.0"
                    step="0.1"
                    disabled={labelCfg.codePrintMode === 'QR'}
                    value={formData.barcode_bar_width ?? labelCfg.barWidth}
                    onChange={(e) => handleCustomFieldChange('barcode_bar_width', e.target.value)}
                    className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">QR Size (mm)</label>
                  <input
                    type="number"
                    min="8"
                    max="60"
                    step="0.5"
                    disabled={labelCfg.codePrintMode === 'BARCODE'}
                    value={formData.qr_size_mm ?? labelCfg.qrSizeMm}
                    onChange={(e) => handleCustomFieldChange('qr_size_mm', e.target.value)}
                    className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Top Offset (mm)</label>
                  <input
                    type="number"
                    min="-10"
                    max="15"
                    step="0.5"
                    value={formData.label_top_offset_mm ?? labelCfg.topOffsetMm}
                    onChange={(e) => handleChange('label_top_offset_mm', e.target.value)}
                    className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Left Offset (mm)</label>
                  <input
                    type="number"
                    min="-10"
                    max="15"
                    step="0.5"
                    value={formData.label_left_offset_mm ?? labelCfg.leftOffsetMm}
                    onChange={(e) => handleChange('label_left_offset_mm', e.target.value)}
                    className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron"
                  />
                </div>
              </div>

              {labelCfg.qrClamped && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 flex items-start space-x-2 text-[11px]">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <span>
                    QR size ({labelCfg.qrSizeMm}×{labelCfg.qrSizeMm}mm) is auto-fitted to <strong>{labelCfg.effectiveQrSizeMm}×{labelCfg.effectiveQrSizeMm}mm</strong> to fit inside your {labelCfg.cellWidthMm}×{labelCfg.heightMm}mm sticker. Increase Label Height (≥25mm) / Width for full {labelCfg.qrSizeMm}×{labelCfg.qrSizeMm}mm QR.
                  </span>
                </div>
              )}

              <div className="flex items-center space-x-2 pt-1">
                <input
                  id="show-ticket-code"
                  type="checkbox"
                  checked={labelCfg.showCode}
                  onChange={(e) => handleChange('show_ticket_code', String(e.target.checked))}
                  className="rounded border-gray-300 text-temple-maroon focus:ring-temple-saffron"
                />
                <label htmlFor="show-ticket-code" className="font-semibold text-gray-700 cursor-pointer">
                  Print ticket code number below barcode / QR
                </label>
              </div>
            </div>

            {/* Live Scaled Row Preview */}
            <div className="lg:col-span-5 bg-stone-100 rounded-xl border border-gray-200 p-4 flex flex-col items-center justify-center space-y-3 overflow-x-auto">
              <div className="text-[11px] font-bold text-gray-600 uppercase tracking-wider text-center">
                Live Label Row Preview ({labelCfg.widthMm} × {labelCfg.heightMm} mm)
              </div>
              <div className="bg-amber-50/70 p-2 rounded-lg border border-dashed border-amber-400">
                <LabelRowPreview codes={sampleCodes} cfg={labelCfg} scale={3.2} isSample />
              </div>
              <div className="text-[10px] text-gray-600 text-center space-y-1 leading-relaxed">
                {labelCfg.codePrintMode !== 'BARCODE' && (
                  <p>
                    QR Size: <strong>{labelCfg.effectiveQrSizeMm} × {labelCfg.effectiveQrSizeMm} mm</strong> (203 DPI pixel-aligned).
                  </p>
                )}
                <p>
                  In Windows <strong>TVS LP46 Neo → Printing Preferences</strong>, set stock size to <strong>{labelCfg.widthMm}mm × {labelCfg.heightMm}mm</strong> with <strong>0 margins</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Thermal Printer & Gate */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-gray-800 flex items-center space-x-2">
            <Printer className="w-4 h-4 text-temple-maroon" />
            <span>Printer &amp; Gate Configuration</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">{t('settings.gate_name')}</label>
              <input
                type="text"
                value={formData.gate_name || ''}
                onChange={(e) => handleChange('gate_name', e.target.value)}
                className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">{t('settings.printer_selection')}</label>
              {printers.length > 0 ? (
                <select
                  value={formData.selected_printer || ''}
                  onChange={(e) => handleChange('selected_printer', e.target.value)}
                  className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron"
                >
                  <option value="">Default OS Printer</option>
                  {printers.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name} {p.isDefault ? '(Default)' : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="TVS LP46 Neo / Empty for default"
                  value={formData.selected_printer || ''}
                  onChange={(e) => handleChange('selected_printer', e.target.value)}
                  className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron"
                />
              )}
            </div>
          </div>
        </div>

        {/* Temple Information */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-gray-800 flex items-center space-x-2">
            <Building className="w-4 h-4 text-temple-saffron" />
            <span>{t('settings.temple_info')}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">{t('settings.temple_name_en')}</label>
              <input
                type="text"
                value={formData.temple_name_en || ''}
                onChange={(e) => handleChange('temple_name_en', e.target.value)}
                className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1 font-tamil">{t('settings.temple_name_ta')}</label>
              <input
                type="text"
                value={formData.temple_name_ta || ''}
                onChange={(e) => handleChange('temple_name_ta', e.target.value)}
                className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron font-tamil"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">{t('settings.address_en')}</label>
              <input
                type="text"
                value={formData.temple_address_en || ''}
                onChange={(e) => handleChange('temple_address_en', e.target.value)}
                className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1 font-tamil">{t('settings.address_ta')}</label>
              <input
                type="text"
                value={formData.temple_address_ta || ''}
                onChange={(e) => handleChange('temple_address_ta', e.target.value)}
                className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-temple-saffron font-tamil"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center space-x-2 px-6 py-3 bg-temple-maroon hover:bg-temple-maroon-dark text-white rounded-xl text-sm font-bold shadow-lg transition disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-amber-300" />
            <span>{saving ? t('common.loading') : t('settings.save_settings')}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
