import { useEffect, useState } from 'react';
import { useGameStore } from '../../state/store';
import { listSaveSlots, SAVE_SLOT_COUNT, type SaveSlotMeta } from '../../engine/save';

export function GameMenuModal({ onClose }: { onClose: () => void }) {
  const saveToSlot = useGameStore((s) => s.saveToSlot);
  const exitToMenu = useGameStore((s) => s.exitToMenu);
  const [slots, setSlots] = useState<SaveSlotMeta[]>([]);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => { listSaveSlots().then(setSlots); }, []);

  const doSave = (slot: number) => {
    saveToSlot(slot).then(() => {
      listSaveSlots().then(setSlots);
      setSavedMsg(`Saved to slot ${slot + 1}.`);
      setTimeout(() => setSavedMsg(null), 1800);
    });
  };

  return (
    <div className="absolute inset-0 z-50 flex items-end justify-center bg-black/60" onClick={onClose}>
      <div className="w-full rounded-t-3xl bg-[var(--surface)] border-t border-[var(--border-soft)] p-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]" onClick={(e) => e.stopPropagation()}>
        <div className="text-lg font-black mb-1" style={{ fontFamily: 'var(--font-display)' }}>Game Menu</div>
        {savedMsg && <div className="text-xs text-[var(--good)] font-semibold mb-2">{savedMsg}</div>}
        <div className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)] mt-3 mb-2">Save Game</div>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {Array.from({ length: SAVE_SLOT_COUNT }).map((_, i) => (
            <button key={i} onClick={() => doSave(i)} className="rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)] py-3 text-xs font-semibold">
              {slots[i] && !slots[i].empty ? `Overwrite ${i + 1}` : `Slot ${i + 1}`}
            </button>
          ))}
        </div>
        <button onClick={exitToMenu} className="w-full py-3 rounded-xl bg-[var(--bad)]/15 border border-[var(--bad)]/35 text-[var(--bad)] text-sm font-bold mb-2">
          Exit to Main Menu
        </button>
        <button onClick={onClose} className="w-full py-3 rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)] text-sm font-semibold">
          Close
        </button>
      </div>
    </div>
  );
}
