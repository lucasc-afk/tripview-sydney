import React, { useRef, useState } from 'react';
import { Check, Copy, Download, RotateCcw, Trash2, Upload, X } from 'lucide-react';

interface SettingsModalProps {
  tripCount: number;
  folderCount: number;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => { ok: boolean; message: string };
  resetDefaults: () => void;
  clearAll: () => void;
  onClose: () => void;
}

const TIMETABLES = [
  { name: 'Sydney Trains & Metro', enabled: true },
  { name: 'Sydney & Regional Buses', enabled: true },
  { name: 'Sydney Ferries', enabled: true },
  { name: 'Sydney & Newcastle Light Rail', enabled: true },
  { name: 'Sydney & Regional School Buses', enabled: true },
  { name: 'NSW TrainLink Intercity', enabled: false },
  { name: 'NSW Regional Coaches', enabled: false },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  tripCount,
  folderCount,
  exportBackupJson,
  importBackupJson,
  resetDefaults,
  clearAll,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pasteText, setPasteText] = useState('');
  const [showPaste, setShowPaste] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const handleDownload = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tripview-sydney-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus({ ok: true, message: 'Backup JSON file downloaded.' });
  };

  const handleCopy = async () => {
    const json = exportBackupJson();
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setStatus({ ok: true, message: 'Backup JSON copied to clipboard.' });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setShowPaste(true);
      setPasteText(json);
      setStatus({ ok: true, message: 'Select and copy the JSON below.' });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = importBackupJson(String(reader.result || ''));
      setStatus(result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportPaste = () => {
    if (!pasteText.trim()) return;
    const result = importBackupJson(pasteText);
    setStatus(result);
    if (result.ok) setPasteText('');
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-[#111113]">
      <div className="ios-header-glass pt-safe flex items-center justify-between px-4 pb-3 shrink-0">
        <button type="button" onClick={onClose} className="ios-glass-btn" aria-label="Close settings">
          <X className="w-5 h-5" />
        </button>
        <h2 className="text-[17px] font-semibold tracking-tight">Settings &amp; Backup</h2>
        <div className="w-10" />
      </div>

      <div className="tv-scroll flex-1 px-4 pt-4 pb-safe space-y-5">
        {status && (
          <div
            className={`rounded-2xl px-4 py-3 text-[13.5px] font-medium border ${
              status.ok
                ? 'bg-[#30D158]/15 border-[#30D158]/40 text-[#6EE787]'
                : 'bg-[#FF453A]/15 border-[#FF453A]/40 text-[#FF8A80]'
            }`}
          >
            {status.message}
          </div>
        )}

        {/* Storage summary */}
        <section>
          <div className="px-2 pb-1.5 text-[12.5px] font-medium uppercase tracking-wide text-white/50">
            Local Persistence
          </div>
          <div className="rounded-[14px] bg-[#1C1C1E] overflow-hidden divide-y divide-white/10">
            <div className="flex items-center justify-between px-4 py-3 text-[15px]">
              <span className="text-white/90">Saved Trips</span>
              <span className="text-white/55 tabular-nums">{tripCount}</span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-[15px]">
              <span className="text-white/90">Folders</span>
              <span className="text-white/55 tabular-nums">{folderCount}</span>
            </div>
            <div className="px-4 py-2.5 text-[12.5px] text-white/50 leading-snug">
              All routes, folders, and ordering are permanently stored in your browser&apos;s{' '}
              <code className="text-white/75">localStorage</code>. Export a JSON backup anytime to transfer to another device.
            </div>
          </div>
        </section>

        {/* Backup / Restore */}
        <section>
          <div className="px-2 pb-1.5 text-[12.5px] font-medium uppercase tracking-wide text-white/50">
            Backup &amp; Restore (JSON)
          </div>
          <div className="rounded-[14px] bg-[#1C1C1E] overflow-hidden divide-y divide-white/10">
            <button
              type="button"
              onClick={handleDownload}
              className="w-full flex items-center justify-between px-4 py-3.5 text-[15px] text-[#0A84FF] active:bg-[#2C2C2E] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 font-medium">
                <Download className="w-[18px] h-[18px]" />
                Export Backup (.json)
              </span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="w-full flex items-center justify-between px-4 py-3.5 text-[15px] text-[#0A84FF] active:bg-[#2C2C2E] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 font-medium">
                {copied ? <Check className="w-[18px] h-[18px] text-[#30D158]" /> : <Copy className="w-[18px] h-[18px]" />}
                {copied ? 'Copied!' : 'Copy Backup JSON'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full flex items-center justify-between px-4 py-3.5 text-[15px] text-[#0A84FF] active:bg-[#2C2C2E] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 font-medium">
                <Upload className="w-[18px] h-[18px]" />
                Import Backup File (.json)
              </span>
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleFileChange} />
            <button
              type="button"
              onClick={() => setShowPaste((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3 text-[14.5px] text-white/80 active:bg-[#2C2C2E] transition-colors cursor-pointer"
            >
              <span>{showPaste ? 'Hide JSON Paste Box' : 'Paste Backup JSON Manually'}</span>
            </button>
            {showPaste && (
              <div className="p-3 space-y-2.5 bg-[#151517]">
                <textarea
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  rows={5}
                  placeholder='{"app":"TripView Web","folders":[],"trips":[...]}'
                  className="w-full rounded-xl bg-[#2C2C2E] p-3 text-[12px] font-mono text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-[#0A84FF]"
                />
                <button
                  type="button"
                  onClick={handleImportPaste}
                  className="w-full rounded-xl bg-[#0A84FF] py-2.5 text-[14px] font-semibold text-white active:opacity-85 cursor-pointer"
                >
                  Restore from Pasted JSON
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Active Timetables */}
        <section>
          <div className="px-2 pb-1.5 text-[12.5px] font-medium uppercase tracking-wide text-white/50">
            Manage Timetables (5 of 7)
          </div>
          <div className="rounded-[14px] bg-[#1C1C1E] overflow-hidden divide-y divide-white/10">
            {TIMETABLES.map((tt) => (
              <div key={tt.name} className="flex items-center justify-between px-4 py-3 text-[14.5px]">
                <span className={tt.enabled ? 'text-white' : 'text-white/40'}>{tt.name}</span>
                {tt.enabled ? (
                  <span className="flex items-center gap-1 text-[12px] font-medium text-[#30D158]">
                    <span className="w-2 h-2 rounded-full bg-[#30D158]" />
                    Live
                  </span>
                ) : (
                  <span className="text-[12px] text-white/35">Optional</span>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Reset / Danger */}
        <section>
          <div className="rounded-[14px] bg-[#1C1C1E] overflow-hidden divide-y divide-white/10">
            <button
              type="button"
              onClick={() => {
                resetDefaults();
                setStatus({ ok: true, message: 'Default Sydney routes restored.' });
              }}
              className="w-full flex items-center gap-3 px-4 py-3.5 text-[15px] text-[#FF9F0A] active:bg-[#2C2C2E] cursor-pointer"
            >
              <RotateCcw className="w-[18px] h-[18px]" />
              Reset to Default Routes
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Clear all saved trips and folders?')) {
                  clearAll();
                  setStatus({ ok: true, message: 'All saved trips cleared.' });
                }
              }}
              className="w-full flex items-center gap-3 px-4 py-3.5 text-[15px] text-[#FF453A] active:bg-[#2C2C2E] cursor-pointer"
            >
              <Trash2 className="w-[18px] h-[18px]" />
              Delete All Saved Trips
            </button>
          </div>
        </section>

        <p className="text-center text-[11.5px] text-white/40 pb-4 leading-relaxed">
          Data powered live by Transport for NSW Open Data APIs.<br />
          API credentials are securely proxied server-side via <code>/api/tfnsw</code>.
        </p>
      </div>
    </div>
  );
};
