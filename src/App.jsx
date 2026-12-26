import { useCallback, useEffect, useState } from 'react';
import { WORLDS } from './data/worlds.js';
import { loadProgress, saveProgress, completeMission, recordMissed, clearWeak } from './game/progress.js';
import { loadCustomWorlds, saveCustomWorlds, prepareNewWorld } from './game/worldStore.js';
import { makePractice } from './api.js';
import MapScreen from './screens/MapScreen.jsx';
import MissionScreen from './screens/MissionScreen.jsx';
import PipRoom from './screens/PipRoom.jsx';
import NewWorldScreen from './screens/NewWorldScreen.jsx';
import BossScreen from './screens/BossScreen.jsx';
import OpeningScreen from './screens/OpeningScreen.jsx';
import { completeBoss } from './game/boss.js';
import EvolveScene from './components/EvolveScene.jsx';
import AchievementToast from './components/AchievementToast.jsx';
import { checkAchievements, touchStreak, todayString } from './game/achievements.js';
import { levelUps } from './game/levels.js';

// App owns what every screen shares: which screen is open, the worlds, and
// the player's progress. Screens get what they need and report back through
// callbacks ("lifting state up"), so there's one source of truth.
export default function App() {
  // The opening screen shows once per browser tab session (sessionStorage), so
  // it greets you when you arrive but doesn't replay on every refresh.
  // Add ?intro to the address (localhost:5173/?intro) to replay it on every
  // load, which is handy when practising or recording a demo.
  const [view, setView] = useState(() => {
    if (new URLSearchParams(window.location.search).has('intro')) return { screen: 'intro' };
    try { if (sessionStorage.getItem('pocket-universe:intro-seen')) return { screen: 'map' }; } catch { /* storage blocked: just show it */ }
    return { screen: 'intro' };
  });
  const [progress, setProgress] = useState(loadProgress);
  const [customWorlds, setCustomWorlds] = useState(loadCustomWorlds);
  const [worldId, setWorldId] = useState(WORLDS[0].id);
  const [practiceLoading, setPracticeLoading] = useState(null); // weak spot being turned into a mission
  const [evolve, setEvolve] = useState(null); // { from, to } while the evolution scene is playing
  const [toasts, setToasts] = useState([]); // trophies waiting to pop up, oldest first
  // useCallback keeps the same function between renders, so the toast's timer isn't restarted every render.
  const dropToast = useCallback(() => setToasts((t) => t.slice(1)), []);

  // After anything that can earn trophies: check them, save them, queue the pop-ups.
  function withAchievements(next, ctx) {
    const out = checkAchievements(next, { worlds, ...ctx });
    if (out.unlocked.length) setToasts((t) => [...t, ...out.unlocked]);
    return out.progress;
  }

  useEffect(() => { saveProgress(progress); }, [progress]);
  useEffect(() => { saveCustomWorlds(customWorlds); }, [customWorlds]);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const worlds = [...WORLDS, ...customWorlds];
  const world = worlds.find((w) => w.id === worldId) || WORLDS[0];
  const findMission = (id) => worlds.flatMap((w) => w.missions).find((m) => m.id === id);
  const goMap = () => setView({ screen: 'map' });

  // Practice: ask the AI for a fresh mission about the missed idea. If the AI
  // is off (demo mode) or fails, replay the original mission instead.
  async function startPractice(weak) {
    const original = findMission(weak.missionId);
    if (!original) return;
    setPracticeLoading(weak);
    let mission = original;
    try { mission = await makePractice(original, weak.ideaId); } catch { /* fall back to a replay */ }
    setPracticeLoading(null);
    setView({ screen: 'mission', mission, practiceOf: weak });
  }

  let screen;
  if (view.screen === 'intro') {
    screen = <OpeningScreen progress={progress} onStart={() => {
      try { sessionStorage.setItem('pocket-universe:intro-seen', '1'); } catch { /* fine */ }
      goMap();
    }} />;
  } else if (view.screen === 'mission') {
    const mission = view.mission || findMission(view.missionId);
    screen = (
      <MissionScreen
        key={mission.id + (view.practiceOf ? '-practice' : '')}
        mission={mission}
        practice={Boolean(view.practiceOf)}
        progress={progress}
        onExit={goMap}
        onMiss={(missingIds) => { if (!view.practiceOf) setProgress((p) => recordMissed(p, mission, missingIds)); }}
        onComplete={(result) => {
          let outcome = completeMission(progress, mission, result);
          let next = outcome.progress;
          if (view.practiceOf) next = clearWeak(next, view.practiceOf.missionId, view.practiceOf.ideaId);
          next = touchStreak(next, todayString()); // finishing a mission counts as studying today
          next = withAchievements(next, { stars: outcome.stars });
          const ups = levelUps(progress.xp, next.xp);
          if (ups.length) setToasts((t) => [...ups, ...t]); // a level-up shows before trophies
          setProgress(next);
          if (outcome.evolved) setEvolve(outcome.evolved); // play the evolution scene over the win screen
          return { ...outcome, progress: next };
        }}
        onOpenPip={() => setView({ screen: 'pip' })}
      />
    );
  } else if (view.screen === 'boss') {
    screen = (
      <BossScreen world={world} progress={progress} onExit={goMap}
        onWin={(heartsLeft) => {
          const out = completeBoss(progress, world, heartsLeft);
          const ups = levelUps(progress.xp, out.progress.xp);
          if (ups.length) setToasts((t) => [...ups, ...t]);
          setProgress(withAchievements(out.progress, {}));
          return out;
        }} />
    );
  } else if (view.screen === 'pip') {
    screen = <PipRoom world={world} progress={progress} setProgress={setProgress} onBack={goMap} onPlay={(missionId) => setView({ screen: 'mission', missionId })} />;
  } else if (view.screen === 'new') {
    screen = (
      <NewWorldScreen
        onBack={goMap}
        onCreated={(raw) => {
          const w = prepareNewWorld(raw);
          setCustomWorlds((list) => [...list, w]);
          setWorldId(w.id);
          goMap();
        }}
      />
    );
  } else {
    screen = (
      <MapScreen
        world={world}
        worlds={worlds}
        onSwitchWorld={setWorldId}
        progress={progress}
        practiceLoading={practiceLoading}
        onPractice={startPractice}
        onPlay={(missionId) => setView({ screen: 'mission', missionId })}
        onOpenPip={() => setView({ screen: 'pip' })}
        onNewWorld={() => setView({ screen: 'new' })}
        onBoss={() => setView({ screen: 'boss' })}
      />
    );
  }

  return (
    <div className="app">
      {screen}
      {evolve && <EvolveScene {...evolve} wearing={progress.wearing} onDone={() => setEvolve(null)} />}
      {/* Trophies wait until the evolution scene is closed, so the two never overlap. */}
      {!evolve && toasts[0] && <AchievementToast key={toasts[0].id} achievement={toasts[0]} onDone={dropToast} />}
    </div>
  );
}
