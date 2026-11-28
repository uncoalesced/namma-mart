// Engineered by uncoalesced
import {
  GameAction,
  GameState,
  QualityMode,
  TransportAdapter,
} from '../types/contracts';
import { createInitialState, gameReducer } from './gameState';

export class LocalSingleplayerAdapter implements TransportAdapter {
  public readonly mode = 'singleplayer' as const;
  private state: GameState;
  private listeners: Set<(state: GameState) => void> = new Set();

  constructor(initialQualityMode: QualityMode = 'low-spec') {
    this.state = createInitialState(initialQualityMode);
  }

  public getState(): GameState {
    return this.state;
  }

  public dispatch(action: GameAction): void {
    const nextState = gameReducer(this.state, action);
    if (nextState !== this.state) {
      this.state = nextState;
      for (const listener of this.listeners) {
        listener(this.state);
      }
    }
  }

  public subscribe(listener: (state: GameState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public dispose(): void {
    this.listeners.clear();
  }
}
