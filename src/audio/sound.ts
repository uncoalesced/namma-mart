// Engineered by uncoalesced
import {
  GameAction,
  GameState,
  ISoundEngine,
  SoundEffectId,
} from '../types/contracts';

type AudioContextCtor = typeof AudioContext;

const SFX_WAV_MAP: Partial<Record<SoundEffectId, string>> = {
  scan_beep: '/assets/sfx/sfx_scan.wav',
  upi_chime: '/assets/sfx/sfx_upi.wav',
  scooter_horn: '/assets/sfx/sfx_horn.wav',
  cash_register: '/assets/sfx/sfx_cash.wav',
  router_buzz: '/assets/sfx/sfx_alarm.wav',
  order_expired: '/assets/sfx/sfx_error.wav',
};

function resolveAudioContextCtor(): AudioContextCtor | null {
  if (typeof globalThis === 'undefined') {
    return null;
  }
  const win = globalThis as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export function createSoundEngine(): ISoundEngine {
  let ctx: AudioContext | null = null;
  let muted = false;
  let disposed = false;

  function ensureContext(): AudioContext | null {
    if (disposed || muted) {
      return null;
    }
    if (ctx === null) {
      const Ctor = resolveAudioContextCtor();
      if (!Ctor) {
        return null;
      }
      try {
        ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        // Ignore autoplay restriction errors until next user gesture
      });
    }
    return ctx;
  }

  function scheduleTone(
    audioCtx: AudioContext,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    startOffsetSec: number,
    durationSec: number,
    peakGain: number
  ): void {
    const now = audioCtx.currentTime + startOffsetSec;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(0.015, durationSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  function playSynth(id: SoundEffectId): void {
    const audioCtx = ensureContext();
    if (!audioCtx) {
      return;
    }

    switch (id) {
      case 'scan_beep': {
        scheduleTone(audioCtx, 'square', 1480, 1480, 0, 0.08, 0.08);
        break;
      }
      case 'upi_chime': {
        scheduleTone(audioCtx, 'triangle', 660, 660, 0, 0.09, 0.12);
        scheduleTone(audioCtx, 'triangle', 880, 880, 0.09, 0.12, 0.12);
        scheduleTone(audioCtx, 'sine', 1320, 1320, 0.19, 0.18, 0.14);
        break;
      }
      case 'scooter_horn': {
        scheduleTone(audioCtx, 'sawtooth', 420, 415, 0, 0.14, 0.09);
        scheduleTone(audioCtx, 'sawtooth', 525, 520, 0.01, 0.14, 0.07);
        scheduleTone(audioCtx, 'sawtooth', 420, 415, 0.18, 0.14, 0.09);
        break;
      }
      case 'cash_register': {
        scheduleTone(audioCtx, 'square', 980, 1240, 0, 0.06, 0.08);
        scheduleTone(audioCtx, 'sine', 1960, 1960, 0.06, 0.22, 0.12);
        break;
      }
      case 'router_buzz': {
        scheduleTone(audioCtx, 'sawtooth', 140, 95, 0, 0.16, 0.1);
        scheduleTone(audioCtx, 'square', 110, 85, 0.18, 0.14, 0.08);
        break;
      }
      case 'order_expired': {
        scheduleTone(audioCtx, 'sawtooth', 360, 220, 0, 0.18, 0.1);
        scheduleTone(audioCtx, 'sawtooth', 220, 130, 0.19, 0.24, 0.1);
        break;
      }
      case 'coffee_boost': {
        scheduleTone(audioCtx, 'triangle', 440, 660, 0, 0.1, 0.11);
        scheduleTone(audioCtx, 'triangle', 660, 990, 0.1, 0.12, 0.12);
        scheduleTone(audioCtx, 'sine', 990, 1320, 0.21, 0.16, 0.13);
        break;
      }
      default: {
        const exhaustiveCheck: never = id;
        return exhaustiveCheck;
      }
    }
  }

  function play(id: SoundEffectId): void {
    if (disposed || muted) {
      return;
    }

    const wavUrl = SFX_WAV_MAP[id];
    if (
      wavUrl &&
      typeof window !== 'undefined' &&
      typeof window.Audio === 'function'
    ) {
      try {
        const audio = new window.Audio(wavUrl);
        audio.volume = 0.65;
        void audio.play().catch(() => {
          playSynth(id);
        });
        return;
      } catch {
        // Fallback to Web Audio synthesizer
      }
    }

    playSynth(id);
  }

  function setMuted(nextMuted: boolean): void {
    muted = nextMuted;
  }

  function isMuted(): boolean {
    return muted;
  }

  function dispose(): void {
    disposed = true;
    if (ctx && ctx.state !== 'closed') {
      void ctx.close().catch(() => {
        // Safe cleanup in restricted environments
      });
    }
    ctx = null;
  }

  return {
    play,
    setMuted,
    isMuted,
    dispose,
  };
}

export function playSoundForAction(
  sound: ISoundEngine,
  action: GameAction,
  prevState: GameState,
  nextState: GameState
): void {
  if (nextState.stats.ordersExpired > prevState.stats.ordersExpired) {
    sound.play('order_expired');
    return;
  }

  switch (action.type) {
    case 'SCAN_WALKIN_ITEM': {
      const prevScanned = prevState.walkInQueue[0]?.scannedItems.length ?? 0;
      const nextScanned = nextState.walkInQueue[0]?.scannedItems.length ?? 0;
      if (nextScanned > prevScanned) {
        sound.play('scan_beep');
      }
      break;
    }
    case 'PACK_ORDER_ITEM': {
      const prevOrder = prevState.deliveryTickets.find((o) => o.id === action.orderId);
      const nextOrder = nextState.deliveryTickets.find((o) => o.id === action.orderId);
      if (
        prevOrder &&
        nextOrder &&
        nextOrder.packedItems.length > prevOrder.packedItems.length
      ) {
        sound.play('scan_beep');
      }
      break;
    }
    case 'COMPLETE_WALKIN_PAYMENT': {
      if (nextState.stats.walkInsServed > prevState.stats.walkInsServed) {
        sound.play('upi_chime');
      } else if (nextState.upiFrozenSec > 0) {
        sound.play('router_buzz');
      }
      break;
    }
    case 'COMPLETE_STREET_DELIVERY': {
      if (nextState.stats.deliveriesCompleted > prevState.stats.deliveriesCompleted) {
        sound.play('upi_chime');
      }
      break;
    }
    case 'GIVE_TOFFEE_CHANGE': {
      if (nextState.stats.toffeeChangesGiven > prevState.stats.toffeeChangesGiven) {
        sound.play('cash_register');
      }
      break;
    }
    case 'SETTLE_CARRY_BAG': {
      if (prevState.carryBagDisputeActive && !nextState.carryBagDisputeActive) {
        sound.play('cash_register');
      }
      break;
    }
    case 'SCOOTER_HORN': {
      sound.play('scooter_horn');
      break;
    }
    case 'MASH_REBOOT_ROUTER': {
      if (
        nextState.routerRebootProgress !== prevState.routerRebootProgress ||
        (prevState.upiFrozenSec > 0 && nextState.upiFrozenSec === 0)
      ) {
        sound.play('router_buzz');
      }
      break;
    }
    case 'TRIGGER_COFFEE_BOOST': {
      if (prevState.coffeeBoostSec <= 0 && nextState.coffeeBoostSec > 0) {
        sound.play('coffee_boost');
      }
      break;
    }
    case 'SCOOTER_COLLISION': {
      sound.play('order_expired');
      break;
    }
    case 'TICK': {
      if (prevState.activeEvent !== 'UPI_DOWN' && nextState.activeEvent === 'UPI_DOWN') {
        sound.play('router_buzz');
      }
      break;
    }
    default:
      break;
  }
}
