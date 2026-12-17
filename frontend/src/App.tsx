import CharacterSelect from './components/CharacterSelect';
import FinalBoss from './components/FinalBoss';
import Hero from './components/Hero';
import HighScores from './components/HighScores';
import LevelBand from './components/LevelBand';
import Nav from './components/Nav';
import PlayerProfile from './components/PlayerProfile';
import SelectedWork from './components/SelectedWork';

export default function App() {
  return (
    <div id="top" className="grain min-h-screen bg-cream font-cond text-ink antialiased">
      <Nav />
      <main>
        <Hero />
        <LevelBand level={1} />
        <SelectedWork />
        <LevelBand level={2} />
        <PlayerProfile />
        <LevelBand level={3} />
        <CharacterSelect />
        <LevelBand level={4} />
        <HighScores />
        <FinalBoss />
      </main>
    </div>
  );
}
