import { useState } from 'react';
import { useGameStore } from './state/store';
import { MainMenuScreen } from './ui/screens/MainMenuScreen';
import { CharacterCreationScreen } from './ui/screens/CharacterCreationScreen';
import { HomeScreen } from './ui/screens/HomeScreen';
import { RosterScreen } from './ui/screens/RosterScreen';
import { RankingsScreen } from './ui/screens/RankingsScreen';
import { HistoryScreen } from './ui/screens/HistoryScreen';
import { BuzzScreen } from './ui/screens/BuzzScreen';
import { BottomNav } from './ui/components/BottomNav';
import { GameMenuModal } from './ui/components/GameMenuModal';
import { InterviewModal } from './ui/components/InterviewModal';
import { OffCourtEventModal } from './ui/components/OffCourtEventModal';

export default function App() {
  const game = useGameStore((s) => s.game);
  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);
  const [menuOpen, setMenuOpen] = useState(false);

  if (!game) {
    return screen === 'creation' ? <CharacterCreationScreen /> : <MainMenuScreen />;
  }

  return (
    <div className="min-h-full relative">
      {screen === 'home' && <HomeScreen />}
      {screen === 'roster' && <RosterScreen />}
      {screen === 'rankings' && <RankingsScreen />}
      {screen === 'history' && <HistoryScreen />}
      {screen === 'buzz' && <BuzzScreen />}
      <BottomNav screen={screen} onSelect={setScreen} onMenu={() => setMenuOpen(true)} />
      {menuOpen && <GameMenuModal onClose={() => setMenuOpen(false)} />}
      <InterviewModal />
      <OffCourtEventModal />
    </div>
  );
}
