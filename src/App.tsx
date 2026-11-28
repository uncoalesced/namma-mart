// Engineered by uncoalesced
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createSoundEngine, playSoundForAction } from './audio/sound';
import { LocalSingleplayerAdapter } from './core';
import { createNammaMartScene } from './scene';
import {
  GameAction,
  GameState,
  INammaMartScene3D,
  ISoundEngine,
  QualityMode,
} from './types/contracts';
import {
  EndScreen,
  GameHud,
  LandingScreen,
  StationOverlay,
  detectRecommendedQualityMode,
} from './ui';

export const App: React.FC = () => {
  const initialQualityRef = useRef<QualityMode>(detectRecommendedQualityMode());
  const adapterRef = useRef<LocalSingleplayerAdapter | null>(null);
  if (adapterRef.current === null) {
    adapterRef.current = new LocalSingleplayerAdapter(initialQualityRef.current);
  }

  const soundRef = useRef<ISoundEngine | null>(null);
  if (soundRef.current === null) {
    soundRef.current = createSoundEngine();
  }

  const [state, setState] = useState<GameState>(() => adapterRef.current!.getState());
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const sceneHostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<INammaMartScene3D | null>(null);

  const dispatchAction = useCallback((action: GameAction) => {
    const adapter = adapterRef.current;
    const sound = soundRef.current;
    if (!adapter) return;
    const before = adapter.getState();
    adapter.dispatch(action);
    const after = adapter.getState();
    if (sound) {
      playSoundForAction(sound, action, before, after);
    }
  }, []);

  useEffect(() => {
    const adapter = adapterRef.current;
    if (!adapter) return;
    const unsubscribe = adapter.subscribe((nextState) => {
      setState(nextState);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const host = sceneHostRef.current;
    if (!host) return;

    const scene = createNammaMartScene({
      onAction: dispatchAction,
    });
    sceneRef.current = scene;
    scene.setQualityMode(
      adapterRef.current?.getState().qualityMode ?? initialQualityRef.current
    );
    scene.mount(host);

    let rafId = 0;
    let lastMs = performance.now();

    const frame = (nowMs: number) => {
      const rawDt = (nowMs - lastMs) / 1000;
      lastMs = nowMs;
      const dtSec = Math.min(0.1, Math.max(0.001, rawDt));

      const adapter = adapterRef.current;
      if (adapter) {
        const current = adapter.getState();
        if (current.phase === 'playing') {
          const tickAction: GameAction = { type: 'TICK', dtSec };
          const before = current;
          adapter.dispatch(tickAction);
          const after = adapter.getState();
          if (soundRef.current) {
            playSoundForAction(soundRef.current, tickAction, before, after);
          }
        }
        scene.update(adapter.getState(), dtSec);
      }
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      scene.dispose();
      sceneRef.current = null;
    };
  }, [dispatchAction]);

  useEffect(() => {
    return () => {
      adapterRef.current?.dispose();
      soundRef.current?.dispose();
    };
  }, []);

  const handleSelectQuality = useCallback(
    (mode: QualityMode) => {
      dispatchAction({ type: 'SET_QUALITY_MODE', qualityMode: mode });
      sceneRef.current?.setQualityMode(mode);
    },
    [dispatchAction]
  );

  const handleStartShift = useCallback(() => {
    const mode = adapterRef.current?.getState().qualityMode ?? 'low-spec';
    dispatchAction({ type: 'START_SHIFT', qualityMode: mode });
    soundRef.current?.play('coffee_boost');
  }, [dispatchAction]);

  const handlePlayAgain = useCallback(() => {
    const mode = adapterRef.current?.getState().qualityMode ?? 'low-spec';
    dispatchAction({ type: 'START_SHIFT', qualityMode: mode });
  }, [dispatchAction]);

  const handleToggleMute = useCallback(() => {
    const sound = soundRef.current;
    if (!sound) return;
    const nextMuted = !sound.isMuted();
    sound.setMuted(nextMuted);
    setIsMuted(nextMuted);
  }, []);

  const handleCoffeeBoost = useCallback(() => {
    dispatchAction({ type: 'TRIGGER_COFFEE_BOOST' });
  }, [dispatchAction]);

  return (
    <main className="relative w-full h-full bg-midnight text-parchment overflow-hidden select-none">
      <div
        ref={sceneHostRef}
        className="fixed inset-0 z-0"
        aria-label="Namma Mart 3D World"
      />

      {state.phase === 'lobby' && (
        <LandingScreen
          qualityMode={state.qualityMode}
          onSelectQualityMode={handleSelectQuality}
          onStartShift={handleStartShift}
        />
      )}

      {state.phase === 'playing' && (
        <>
          <GameHud
            state={state}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onTriggerCoffeeBoost={handleCoffeeBoost}
          />
          <StationOverlay state={state} onAction={dispatchAction} />
        </>
      )}

      {state.phase === 'ended' && (
        <EndScreen state={state} onPlayAgain={handlePlayAgain} />
      )}
    </main>
  );
};
