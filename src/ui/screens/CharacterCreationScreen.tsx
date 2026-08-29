import { useState } from 'react';
import { useGameStore } from '../../state/store';
import { POSITIONS, type Position } from '../../engine/types';
import { INTERNATIONAL_COUNTRIES, type CountryOption } from '../../engine/names';
import { Card, PrimaryButton, SecondaryButton } from '../components/Card';

const SKIN_TONES = ['#8d5524', '#c68642', '#e0ac69', '#f1c27d', '#ffdbac'];
const HAIR_COLORS = ['#1c1c1c', '#3b2314', '#6b4423', '#a05a2c', '#c9c9c9'];
const HAIR_STYLES = ['Short', 'Afro', 'Bald', 'Braids', 'Long'];

const POSITION_LABELS: Record<Position, string> = { PG: 'Point Guard', SG: 'Shooting Guard', SF: 'Small Forward', PF: 'Power Forward', C: 'Center' };

export function CharacterCreationScreen() {
  const startNewCareer = useGameStore((s) => s.startNewCareer);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [jerseyNumber, setJerseyNumber] = useState(23);
  const [skinTone, setSkinTone] = useState(SKIN_TONES[2]);
  const [hairColor, setHairColor] = useState(HAIR_COLORS[0]);
  const [hairStyle, setHairStyle] = useState(HAIR_STYLES[0]);
  const [position, setPosition] = useState<Position>('PG');
  const [pathway, setPathway] = useState<'usa' | 'international'>('usa');
  const [country, setCountry] = useState<CountryOption>(INTERNATIONAL_COUNTRIES[0]);

  const canStart = firstName.trim().length > 0 && lastName.trim().length > 0;

  const doStart = () => {
    if (!canStart) return;
    startNewCareer({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      jerseyNumber,
      appearance: { skinTone, hairColor, hairStyle },
      pathway,
      country: pathway === 'international' ? country : undefined,
      positionPreference: position,
    });
  };

  return (
    <div className="px-4 py-6 flex flex-col gap-4 pb-10">
      <div className="text-center mb-2">
        <div className="text-2xl font-black" style={{ fontFamily: 'var(--font-display)' }}>Create Your Player</div>
        <div className="text-xs text-[var(--ink-faint)] mt-1">Nobody hands you a spot. You earn it.</div>
      </div>

      <div className="flex justify-center">
        <div className="w-20 h-20 rounded-full border-2 border-[var(--border)] flex items-center justify-center text-2xl font-black" style={{ background: skinTone, color: hairColor }}>
          {firstName ? firstName[0] : '?'}{lastName ? lastName[0] : ''}
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First name" className="rounded-lg bg-[var(--bg-tint)] border border-[var(--border-soft)] px-3 py-2 text-sm text-[var(--ink)]" />
            <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last name" className="rounded-lg bg-[var(--bg-tint)] border border-[var(--border-soft)] px-3 py-2 text-sm text-[var(--ink)]" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(['male', 'female'] as const).map((g) => (
              <button key={g} onClick={() => setGender(g)} className={`py-2 rounded-lg text-xs font-semibold border ${gender === g ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]' : 'bg-[var(--bg-tint)] border-[var(--border-soft)]'}`}>
                {g === 'male' ? 'Male' : 'Female'}
              </button>
            ))}
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-[var(--ink-faint)] mb-1.5 font-bold">Jersey Number</div>
            <input type="number" min={0} max={99} value={jerseyNumber} onChange={(e) => setJerseyNumber(Math.max(0, Math.min(99, Number(e.target.value))))} className="w-24 rounded-lg bg-[var(--bg-tint)] border border-[var(--border-soft)] px-3 py-2 text-sm text-[var(--ink)]" />
          </div>
        </div>
      </Card>

      <Card>
        <div className="text-[10px] uppercase tracking-wide text-[var(--ink-faint)] mb-1.5 font-bold">Skin Tone</div>
        <div className="flex gap-2 mb-3">
          {SKIN_TONES.map((c) => (
            <button key={c} onClick={() => setSkinTone(c)} className={`w-8 h-8 rounded-full border-2 ${skinTone === c ? 'border-[var(--accent)]' : 'border-transparent'}`} style={{ background: c }} />
          ))}
        </div>
        <div className="text-[10px] uppercase tracking-wide text-[var(--ink-faint)] mb-1.5 font-bold">Hair Color</div>
        <div className="flex gap-2 mb-3">
          {HAIR_COLORS.map((c) => (
            <button key={c} onClick={() => setHairColor(c)} className={`w-8 h-8 rounded-full border-2 ${hairColor === c ? 'border-[var(--accent)]' : 'border-transparent'}`} style={{ background: c }} />
          ))}
        </div>
        <div className="text-[10px] uppercase tracking-wide text-[var(--ink-faint)] mb-1.5 font-bold">Hair Style</div>
        <div className="flex gap-2 flex-wrap">
          {HAIR_STYLES.map((h) => (
            <button key={h} onClick={() => setHairStyle(h)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${hairStyle === h ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]' : 'bg-[var(--bg-tint)] border-[var(--border-soft)]'}`}>
              {h}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <div className="text-[10px] uppercase tracking-wide text-[var(--ink-faint)] mb-1.5 font-bold">Position Preference</div>
        <div className="grid grid-cols-5 gap-1.5">
          {POSITIONS.map((p) => (
            <button key={p} onClick={() => setPosition(p)} className={`py-2 rounded-lg text-xs font-bold border ${position === p ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]' : 'bg-[var(--bg-tint)] border-[var(--border-soft)]'}`}>
              {p}
            </button>
          ))}
        </div>
        <div className="text-[11px] text-[var(--ink-faint)] mt-2">{POSITION_LABELS[position]} — your role can still shift as you develop.</div>
      </Card>

      <Card>
        <div className="text-[10px] uppercase tracking-wide text-[var(--ink-faint)] mb-1.5 font-bold">Where Your Journey Starts</div>
        <div className="flex flex-col gap-2">
          <button onClick={() => setPathway('usa')} className={`text-left px-3 py-3 rounded-xl border-2 ${pathway === 'usa' ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border-soft)] bg-[var(--bg-tint)]'}`}>
            <div className="text-sm font-bold">🇺🇸 USA High School</div>
            <div className="text-[11px] text-[var(--ink-faint)] mt-0.5">Age 14, unproven freshman walk-on. Try out for the team — nothing is handed to you.</div>
          </button>
          <button onClick={() => setPathway('international')} className={`text-left px-3 py-3 rounded-xl border-2 ${pathway === 'international' ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border-soft)] bg-[var(--bg-tint)]'}`}>
            <div className="text-sm font-bold">🌍 International Academy</div>
            <div className="text-[11px] text-[var(--ink-faint)] mt-0.5">Join a professional feeder club overseas as a teen — a real alternate road to the pros.</div>
          </button>
        </div>
        {pathway === 'international' && (
          <div className="mt-3">
            <div className="text-[10px] uppercase tracking-wide text-[var(--ink-faint)] mb-1.5 font-bold">Country</div>
            <div className="grid grid-cols-2 gap-1.5">
              {INTERNATIONAL_COUNTRIES.map((c) => (
                <button key={c.country} onClick={() => setCountry(c)} className={`py-2 rounded-lg text-xs font-semibold border ${country.country === c.country ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]' : 'bg-[var(--bg-tint)] border-[var(--border-soft)]'}`}>
                  {c.country}
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>

      <PrimaryButton disabled={!canStart} onClick={doStart}>Begin Your Career</PrimaryButton>
      <SecondaryButton onClick={() => useGameStore.getState().setScreen('menu')}>Back</SecondaryButton>
    </div>
  );
}
