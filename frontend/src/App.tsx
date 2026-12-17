import Achievements from './components/Achievements';
import CharacterSelect from './components/CharacterSelect';
import FinalBoss from './components/FinalBoss';
import Hero from './components/Hero/Hero';
import HighScores from './components/HighScores';
import LevelBand from './components/LevelBand';
import Nav from './components/Nav';
import PlayerProfile from './components/PlayerProfile';
import SelectedWork from './components/SelectedWork';

export default function App() {
  return (
    <div id="top" className="grain min-h-screen bg-cream font-cond text-ink antialiased">
      <Nav />
      <main id="main-content">
        <Hero />
        <LevelBand level={1} />
        <SelectedWork />
        <LevelBand level={2} />
        <PlayerProfile />
        <LevelBand level={3} />
        <CharacterSelect />
        <LevelBand level={4} />
        <Achievements />
        <HighScores />
        <FinalBoss />
      </main>
    </div>
  );
}
