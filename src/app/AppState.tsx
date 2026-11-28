import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react';

type State = {
  profileName: string;
  sidebarOpen: boolean;
  language: 'cpp' | 'python';
  selectedExample: string;
  reducedMotion: boolean;
  completed: number;
  score: number;
  streak: number;
  visited: string[];
  challengePoints: number;
  predictions: number;
  predictionCorrect: number;
  demoData: boolean;
  bubbleStep: number;
  heatmap: number[];
  resetVersion: number;
};
type Action =
  | { type: 'set-profile-name'; value: string }
  | { type: 'toggle-sidebar' }
  | { type: 'set-language'; value: 'cpp' | 'python' }
  | { type: 'set-example'; value: string }
  | { type: 'toggle-motion' }
  | { type: 'complete'; score?: number }
  | { type: 'challenge-points'; value: number }
  | { type: 'prediction'; correct: boolean }
  | { type: 'visit'; value: string }
  | { type: 'save-bubble-step'; value: number }
  | { type: 'reset' };

const demoHeatmap = Array.from({ length: 84 }, (_, i) =>
  [22, 44, 64].includes(i) ? 3 : [9, 19, 27, 38, 43, 58, 70, 78].includes(i) ? 2 : [0, 4, 8, 11, 16, 21, 26, 30, 35, 41, 47, 54, 59, 67, 73, 80].includes(i) ? 1 : 0,
);
const defaults: State = {
  profileName: '',
  sidebarOpen: true, language: 'cpp', selectedExample: 'Bubble Sort', reducedMotion: false,
  completed: 3, score: 480, streak: 4, visited: ['Arrays', 'Sorting'], challengePoints: 160,
  predictions: 11, predictionCorrect: 9, demoData: true, bubbleStep: 0, heatmap: demoHeatmap, resetVersion: 0,
};
function load(): State {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem('tracelab-v1') ?? 'null');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return defaults;
    const saved = parsed as Partial<State>;
    const number = (value: unknown, fallback: number) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
    return {
      ...defaults,
      profileName: typeof saved.profileName === 'string' ? saved.profileName.slice(0, 40) : defaults.profileName,
      sidebarOpen: typeof saved.sidebarOpen === 'boolean' ? saved.sidebarOpen : defaults.sidebarOpen,
      language: saved.language === 'python' ? 'python' : 'cpp',
      selectedExample: typeof saved.selectedExample === 'string' && ['Bubble Sort', 'Selection Sort', 'Binary Search', 'Linear Search', 'Loop sum', 'Factorial recursion', 'Stack operations', 'Queue operations'].includes(saved.selectedExample) ? saved.selectedExample : defaults.selectedExample,
      reducedMotion: typeof saved.reducedMotion === 'boolean' ? saved.reducedMotion : defaults.reducedMotion,
      completed: number(saved.completed, defaults.completed), score: number(saved.score, defaults.score),
      streak: number(saved.streak, defaults.streak), challengePoints: number(saved.challengePoints, defaults.challengePoints),
      predictions: number(saved.predictions, defaults.predictions), predictionCorrect: number(saved.predictionCorrect, defaults.predictionCorrect),
      visited: Array.isArray(saved.visited) ? saved.visited.filter((value): value is string => typeof value === 'string') : defaults.visited,
      demoData: typeof saved.demoData === 'boolean' ? saved.demoData : true,
      bubbleStep: number(saved.bubbleStep, 0),
      heatmap: Array.isArray(saved.heatmap) ? saved.heatmap.slice(-84).map((value) => number(value, 0)) : defaults.heatmap,
      resetVersion: number(saved.resetVersion, 0),
    };
  } catch { return defaults; }
}
function clearDemo(state: State): State {
  if (!state.demoData) return state;
  return { ...state, demoData: false, completed: 0, score: 0, streak: 0, visited: [], challengePoints: 0, predictions: 0, predictionCorrect: 0, heatmap: Array(84).fill(0) as number[] };
}
function addSession(state: State): number[] {
  const values = state.heatmap.length === 84 ? [...state.heatmap] : Array(84).fill(0) as number[];
  values[83] = (values[83] ?? 0) + 1;
  return values;
}
function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'set-profile-name': return { ...s, profileName: a.value.slice(0, 40) };
    case 'toggle-sidebar': return { ...s, sidebarOpen: !s.sidebarOpen };
    case 'set-language': return { ...s, language: a.value };
    case 'set-example': return { ...s, selectedExample: a.value };
    case 'toggle-motion': return { ...s, reducedMotion: !s.reducedMotion };
    case 'save-bubble-step': return { ...s, bubbleStep: Math.max(0, Math.floor(a.value)) };
    case 'complete': { const base = clearDemo(s); return { ...base, completed: base.completed + 1, score: base.score + (a.score ?? 25), streak: base.streak + 1, heatmap: addSession(base) }; }
    case 'challenge-points': { const base = clearDemo(s); return { ...base, challengePoints: base.challengePoints + a.value, score: base.score + a.value, heatmap: addSession(base) }; }
    case 'prediction': { const base = clearDemo(s); return { ...base, predictions: base.predictions + 1, predictionCorrect: base.predictionCorrect + (a.correct ? 1 : 0), heatmap: addSession(base) }; }
    case 'visit': { const base = clearDemo(s); return { ...base, visited: [...new Set([...base.visited, a.value])], heatmap: addSession(base) }; }
    case 'reset': return { ...s, completed: 0, score: 0, streak: 0, visited: [], challengePoints: 0, predictions: 0, predictionCorrect: 0, demoData: false, bubbleStep: 0, heatmap: Array(84).fill(0) as number[], resetVersion: s.resetVersion + 1 };
  }
}
const Context = createContext<{ state: State; dispatch: React.Dispatch<Action> } | null>(null);
export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => { try { localStorage.setItem('tracelab-v1', JSON.stringify(state)); } catch { /* storage can be unavailable */ } }, [state]);
  return <Context.Provider value={{ state, dispatch }}>{children}</Context.Provider>;
}
export function useAppState() { const value = useContext(Context); if (!value) throw new Error('AppProvider missing'); return value; }
