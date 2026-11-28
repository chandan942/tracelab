import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Code2, Copy, Gauge, Pause, Play, RotateCcw, Sparkles, Terminal, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { exampleGroups, type Step } from '../data/trace';
import { staticTraceEngine } from '../engine/TraceEngine';
import { useAppState } from '../app/AppState';
import { TraceBadge } from '../components/TraceBadge';
import { FeedbackPrompt } from './Feedback';

type Tab = 'Code' | 'Visual' | 'Variables' | 'Output' | 'Stack';
const tabs: Tab[] = ['Code', 'Visual', 'Variables', 'Output', 'Stack'];
const maxBarHeight = 108;
const minBarHeight = 12;
const exampleById: Record<string, string> = {
  'bubble-sort': 'Bubble Sort', 'bubble-cpp': 'Bubble Sort', 'bubble-python': 'Bubble Sort',
  'selection-sort': 'Selection Sort', 'binary-search': 'Binary Search',
  factorial: 'Factorial recursion', 'linear-search': 'Linear Search', 'loop-sum': 'Loop sum',
  'stack-operations': 'Stack operations', 'queue-operations': 'Queue operations',
};
const exampleId = (name: string) => Object.entries(exampleById).find(([, title]) => title === name)?.[0] ?? 'bubble-sort';

export function Studio() {
  const { state, dispatch } = useAppState();
  const [searchParams, setSearchParams] = useSearchParams();
  const displayLanguage = ['Binary Search', 'Selection Sort', 'Factorial recursion', 'Stack operations', 'Queue operations'].includes(state.selectedExample) ? 'cpp' : state.language;
  const trace = staticTraceEngine.getTrace(state.selectedExample, displayLanguage);
  const [index, setIndex] = useState(state.selectedExample === 'Bubble Sort' ? state.bubbleStep : 0);
  const [urlReady, setUrlReady] = useState(false);
  const [breakpoints, setBreakpoints] = useState<number[]>([]);
  const [breakpointStateFor, setBreakpointStateFor] = useState('');
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [predict, setPredict] = useState(true);
  const [responses, setResponses] = useState<Record<number, number>>({});
  const [correct, setCorrect] = useState(0);
  const [asked, setAsked] = useState(0);
  const [tab, setTab] = useState<Tab>('Visual');
  const [toast, setToast] = useState('');
  const [traceFinished, setTraceFinished] = useState(false);
  const [visualized, setVisualized] = useState(true);
  const [flash, setFlash] = useState(false);
  const reduced = useReducedMotion() || state.reducedMotion;
  const lastValues = useRef('');
  const seenResetVersion = useRef(state.resetVersion);
  const seenExample = useRef(state.selectedExample);
  const breakpointExample = exampleId(state.selectedExample);

  const step: Step = trace.steps[index] ?? trace.steps[0];
  const showsStackTab = ['Factorial recursion', 'Stack operations', 'Queue operations'].includes(trace.title);
  const hasStructureVisual = Boolean(step.callStack || step.collection);
  const lines = useMemo(() => trace.source.split('\n'), [trace.source]);
  const hasAnswered = Object.prototype.hasOwnProperty.call(responses, step.index);
  const response = responses[step.index];
  const unansweredPrediction = Boolean(predict && step.predict && !hasAnswered);
  const maxArrayValue = Math.max(1, ...step.array);

  useEffect(() => {
    const requestedId = searchParams.get('example');
    const selected = requestedId ? exampleById[requestedId] : state.selectedExample;
    const requestedTrace = staticTraceEngine.getTrace(selected ?? 'Bubble Sort', ['Binary Search', 'Selection Sort', 'Factorial recursion', 'Stack operations', 'Queue operations'].includes(selected ?? '') ? 'cpp' : state.language);
    const requestedStep = searchParams.get('step');
    const parsedStep = requestedStep === null ? (selected === 'Bubble Sort' ? state.bubbleStep : 0) : Number(requestedStep);
    const invalid = (requestedId !== null && !selected) || !Number.isInteger(parsedStep) || parsedStep < 0 || parsedStep >= requestedTrace.steps.length;
    const title = invalid ? 'Bubble Sort' : selected ?? 'Bubble Sort';
    const nextIndex = invalid ? 0 : parsedStep;
    if (invalid) {
      setToast('That link was invalid. Opened Bubble Sort instead.');
      window.setTimeout(() => setToast(''), 2600);
    }
    seenExample.current = title;
    dispatch({ type: 'set-example', value: title });
    setIndex(nextIndex);
    if (['Factorial recursion', 'Stack operations', 'Queue operations'].includes(title)) setTab('Stack');
    setUrlReady(true);
  // Read a shared link when the query changes; state.language only selects the existing example variant.
  }, [searchParams]);

  useEffect(() => {
    if (!urlReady) return;
    const wantedId = exampleId(state.selectedExample);
    if (searchParams.get('example') !== wantedId || searchParams.get('step') !== String(index)) {
      setSearchParams({ example: wantedId, step: String(index) }, { replace: true });
    }
  }, [urlReady, state.selectedExample, index, searchParams, setSearchParams]);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(`tracelab-breakpoints-${breakpointExample}`) ?? '[]');
      setBreakpoints(Array.isArray(stored) ? stored.filter((line): line is number => Number.isInteger(line) && line > 0) : []);
    } catch { setBreakpoints([]); }
    setBreakpointStateFor(breakpointExample);
  }, [breakpointExample]);

  useEffect(() => {
    if (breakpointStateFor !== breakpointExample) return;
    try { localStorage.setItem(`tracelab-breakpoints-${breakpointExample}`, JSON.stringify(breakpoints)); } catch { /* storage can be unavailable */ }
  }, [breakpointExample, breakpointStateFor, breakpoints]);

  useEffect(() => {
    if (!playing) return;
    if (unansweredPrediction) { setPlaying(false); return; }
    const timer = window.setTimeout(() => {
      if (index >= trace.steps.length - 1) {
        setPlaying(false); setTraceFinished(true); setToast('Walkthrough complete'); dispatch({ type: 'complete' });
        window.setTimeout(() => setToast(''), 2600); return;
      }
      const next = trace.steps[index + 1];
      if (next && breakpoints.includes(next.line)) { setPlaying(false); return; }
      if (predict && next?.predict && responses[next.index] === undefined) {
        setPlaying(false); setIndex(next.index); return;
      }
      setIndex(index + 1);
    }, 850 / speed);
    return () => window.clearTimeout(timer);
  }, [playing, unansweredPrediction, index, trace.steps, predict, responses, speed, dispatch, breakpoints]);

  useEffect(() => {
    const now = JSON.stringify(step.variables);
    if (lastValues.current && now !== lastValues.current) {
      setFlash(true); const timer = window.setTimeout(() => setFlash(false), 500);
      lastValues.current = now; return () => window.clearTimeout(timer);
    }
    lastValues.current = now;
  }, [step]);

  useEffect(() => {
    if (seenResetVersion.current !== state.resetVersion) {
      seenResetVersion.current = state.resetVersion; setIndex(state.bubbleStep); setPlaying(false); setResponses({}); setAsked(0); setCorrect(0); return;
    }
    if (seenExample.current !== state.selectedExample) {
      seenExample.current = state.selectedExample;
      setIndex(state.selectedExample === 'Bubble Sort' ? state.bubbleStep : 0); setPlaying(false); return;
    }
    if (state.selectedExample === 'Bubble Sort') dispatch({ type: 'save-bubble-step', value: index });
  }, [state.selectedExample, state.bubbleStep, state.resetVersion, index, dispatch]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((event.target as HTMLElement).tagName)) return;
      if (event.code === 'Space') { event.preventDefault(); setPlaying((value) => !value); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); goToStep(index + 1); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); goToStep(index - 1); }
      else if (event.key.toLowerCase() === 'r') reset();
      else if (event.key.toLowerCase() === 'p') setPredict((value) => !value);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function goToStep(target: number) {
    setPlaying(false);
    const bounded = Math.max(0, Math.min(trace.steps.length - 1, target));
    if (bounded > index && unansweredPrediction) return;
    if (bounded > index && predict) {
      const pending = trace.steps.slice(index + 1, bounded + 1).find((candidate) => candidate.predict && responses[candidate.index] === undefined);
      setIndex(pending?.index ?? bounded);
    } else setIndex(bounded);
  }

  function answer(choice: number) {
    if (!step.predict || hasAnswered) return;
    setResponses((previous) => ({ ...previous, [step.index]: choice }));
    setAsked((value) => value + 1);
    if (choice === step.predict.answer) setCorrect((value) => value + 1);
  }

  function toggleBreakpoint(line: number) {
    setBreakpoints(previous => previous.includes(line) ? previous.filter(value => value !== line) : [...previous, line].sort((a, b) => a - b));
  }

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(''), 2200);
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(window.location.href); showToast('Link copied'); }
    catch { showToast('Could not copy link'); }
  }

  function skip() { setPlaying(false); setIndex(Math.min(trace.steps.length - 1, index + 1)); }
  function reset() {
    setIndex(0); setPlaying(false); setResponses({}); setAsked(0); setCorrect(0);
    setVisualized(false); window.setTimeout(() => setVisualized(true), 450);
  }

  const isBubbleComparison = trace.title === 'Bubble Sort' && Boolean(step.compared && step.array.length);
  const questionText = isBubbleComparison && step.compared
    ? `arr[${step.compared[0]}] = ${step.array[step.compared[0]]} and arr[${step.compared[1]}] = ${step.array[step.compared[1]]}. Will they swap?`
    : step.predict?.question;

  return <div className="page studio-page">
    <div className="page-heading studio-heading"><div><div className="eyebrow"><Code2 size={14}/> CODE STUDIO <span className="slash">/</span> LEARN BY DOING</div><h1>Let’s trace it <span className="heading-period">together.</span></h1><p>Make a prediction. Follow every step. See how the logic unfolds.</p></div><div className="heading-controls"><span className="score-pill"><Sparkles size={14}/> {correct} <span className="dim">/ {asked} correct</span></span><label className="toggle-label"><input type="checkbox" checked={predict} onChange={() => setPredict((value) => !value)}/><span className="toggle"/><span>Predict mode</span><span className="help" title="Before each key step, make a guess about what happens next."><CircleHelp size={15}/></span></label></div></div>
    <div className="studio-toolbar"><div className="select-wrap"><Code2 size={16}/><select aria-label="Select example" value={state.selectedExample} onChange={(event) => { const nextExample = event.target.value; dispatch({ type: 'set-example', value: nextExample }); if (nextExample === 'Binary Search') dispatch({ type: 'visit', value: 'Searching' }); if (nextExample === 'Selection Sort') dispatch({ type: 'visit', value: 'Sorting' }); if (nextExample === 'Factorial recursion') dispatch({ type: 'visit', value: 'Recursion' }); if (nextExample === 'Stack operations' || nextExample === 'Queue operations') dispatch({ type: 'visit', value: 'Stack & Queue' }); if (['Binary Search', 'Selection Sort', 'Factorial recursion', 'Stack operations', 'Queue operations'].includes(nextExample)) dispatch({ type: 'set-language', value: 'cpp' }); setTab(['Factorial recursion', 'Stack operations', 'Queue operations'].includes(nextExample) ? 'Stack' : 'Visual'); setIndex(0); setPlaying(false); }} >{Object.entries(exampleGroups).map(([group, items]) => <optgroup key={group} label={group}>{items.map((example) => <option key={example}>{example}</option>)}</optgroup>)}</select><ChevronDown size={14}/></div><div className="toolbar-separator"/><div className="select-wrap language-wrap"><span className="language-dot">{displayLanguage === 'cpp' ? 'C' : 'Py'}</span><select aria-label="Select language" value={displayLanguage} disabled={['Binary Search', 'Selection Sort', 'Factorial recursion', 'Stack operations', 'Queue operations'].includes(trace.title)} onChange={(event) => { dispatch({ type: 'set-language', value: event.target.value as 'cpp' | 'python' }); setIndex(0); setPlaying(false); }}><option value="cpp">C++</option><option value="python">Python</option></select><ChevronDown size={14}/></div><span className="toolbar-spacer"/><button className="button button-ghost button-small" aria-label="Copy link" onClick={() => void copyLink()}><Copy size={14}/> Copy link</button><button className="button button-ghost button-small" aria-label="Clear breakpoints" onClick={() => { setBreakpoints([]); showToast('Breakpoints cleared'); }}><Trash2 size={14}/> Clear breakpoints</button><button className="button button-primary button-small" onClick={() => { setIndex(0); setVisualized(true); setToast('Trace ready'); window.setTimeout(() => setToast(''), 1600); }}><Play size={14} fill="currentColor"/> Visualize</button><button className="button button-ghost button-small" onClick={reset}><RotateCcw size={14}/> Reset</button></div>
    <div className="mobile-tabs">{(showsStackTab ? tabs : tabs.filter(item => item !== 'Stack')).map((item) => <button key={item} className={tab === item ? 'selected' : ''} onClick={() => setTab(item)}>{item}</button>)}</div>
    <div className="studio-grid">
      <section className={`panel code-panel ${tab === 'Code' ? 'mobile-active' : ''}`}><div className="panel-heading"><div className="panel-title"><span className="panel-icon purple"><Code2 size={14}/></span><b>Source code</b><span className="file-tag">main.{displayLanguage === 'cpp' ? 'cpp' : 'py'}</span></div><span className="help" title="Source is read only and syntax highlighted"><CircleHelp size={15}/></span></div><div className="code-editor">{visualized ? lines.map((line, lineIndex) => { const lineNumber = lineIndex + 1; const active = breakpoints.includes(lineNumber); return <div className={`code-line ${lineNumber === step.line ? 'line-active' : ''}`} key={lineIndex}><button type="button" className={`line-no breakpoint-toggle ${active ? 'has-breakpoint' : ''}`} aria-label={`Toggle breakpoint on line ${lineNumber}`} aria-pressed={active} onClick={() => toggleBreakpoint(lineNumber)}>{String(lineNumber).padStart(2, '0')}{active && <i aria-hidden="true"/>}</button><code>{highlight(line)}</code>{lineNumber === step.line && <span className="line-marker"/>}</div>; }) : <div className="empty-panel"><Code2 size={22}/><p>Ready when you are</p><button onClick={() => setVisualized(true)}>Visualize this code</button></div>}</div><div className="panel-foot"><span><span className="live-dot"/> {displayLanguage === 'cpp' ? 'C++' : 'Python'} · {trace.title}</span><span>Read only</span></div></section>

      <section className={`panel visual-panel ${tab === 'Visual' || tab === 'Stack' ? 'mobile-active' : ''}`}><div className="panel-heading"><div className="panel-title"><span className="panel-icon cyan"><ActivityIcon/></span><b>{step.callStack ? 'Call stack' : step.collection ? `${step.collection.kind === 'stack' ? 'Stack' : 'Queue'} visualization` : 'Array visualization'}</b></div><div className="panel-heading-right"><TraceBadge/>{!hasStructureVisual && <span className="help" title="Bar height is proportional to each value"><CircleHelp size={15}/></span>}</div></div>
        <div className={`visual-content ${hasStructureVisual ? 'call-stack-visual' : ''}`}>{step.callStack ? <CallStackPanel frames={step.callStack} reduced={reduced}/> : step.collection ? <CollectionPanel collection={step.collection} reduced={reduced}/> : <><div className="visual-caption"><div><span className="eyebrow-small">CURRENT ARRAY</span><div className="array-inline">[{step.array.join(', ')}]</div></div><span className="pass-chip">PASS {typeof step.variables.i === 'number' ? step.variables.i + 1 : 1}</span></div>
          <div className="bar-chart" aria-label={`Array values ${step.array.join(', ')}`} role="img" style={{ '--bar-max': `${maxBarHeight}px` } as React.CSSProperties}>
            {step.array.map((value, position) => {
              const comparing = step.compared?.includes(position) ?? false;
              const swapping = step.swapped?.includes(position) ?? false;
              const sorted = step.sortedFrom !== undefined && (trace.title === 'Selection Sort' ? position < step.sortedFrom : position >= step.sortedFrom);
              const outsideRange = Boolean(step.activeRange && (position < step.activeRange[0] || position > step.activeRange[1]));
              const pointerLabels = Object.entries(step.pointers ?? {}).filter(([, pointerIndex]) => pointerIndex === position).map(([label]) => label);
              const height = Math.max(minBarHeight, value / maxArrayValue * maxBarHeight);
              return <motion.div layout="position" transition={{ duration: reduced ? 0 : .28, ease: 'easeOut' }} key={`${value}-${position}`} className={`bar-column ${outsideRange ? 'outside-range' : ''}`}><div className="bar-value">{value}</div><div className={`array-bar ${comparing ? 'comparing' : ''} ${swapping ? 'swapping' : ''} ${sorted || step.found === position ? 'sorted' : ''}`} style={{ height: `${height}px` }} aria-label={`Value ${value}${comparing ? ', comparing' : ''}${swapping ? ', swapping' : ''}${sorted ? ', sorted' : ''}${step.found === position ? ', found' : ''}`}/><span className="bar-index">[{position}]</span>{pointerLabels.length > 0 && <span className="pointer-labels">{pointerLabels.map((label) => <i key={label}>{label}</i>)}</span>}</motion.div>;
            })}
            {step.compared && step.compared[0] !== step.compared[1] && step.array.length > 1 && <div className="compare-overlay" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${step.array.length}, var(--bar-width))` }}><div className="compare-label" style={{ gridColumn: `${step.compared[0] + 1} / span 2` }}><span>comparing</span><i/></div></div>}
          </div>
          <div className="legend"><span><i className="legend-dot compare"/> Comparing</span><span><i className="legend-dot swap"/> Swapping</span><span><i className="legend-dot sorted"/> Sorted</span></div>
          {unansweredPrediction && step.predict && <div className="predict-card inline-predict-card"><div className="predict-badge"><Sparkles size={15}/></div><div className="predict-copy"><span className="eyebrow-small">YOUR TURN TO PREDICT</span><h3>{questionText}</h3></div><div className="predict-options">{step.predict.options.map((option, choice) => <button key={option} className="button button-outline" onClick={() => answer(choice)}>{isBubbleComparison ? (choice === 0 ? 'Yes' : 'No') : option}</button>)}<button className="skip-button" onClick={skip}>Skip <ChevronRight size={13}/></button></div></div>}
          {!unansweredPrediction && <motion.div key={step.index} initial={reduced ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className="step-explanation"><div className="explain-icon"><Sparkles size={15}/></div><div><b>What’s happening</b><p>{step.explanation}</p></div></motion.div>}
          {hasAnswered && step.predict && <div className={`prediction-result inline-feedback ${response === step.predict.answer ? 'correct' : 'incorrect'}`}><span className="result-icon">{response === step.predict.answer ? <Check size={16}/> : <X size={16}/>}</span><span><b>{response === step.predict.answer ? 'That’s right!' : 'Not quite.'}</b><small>{step.explanation}</small></span></div>}
        </>}
        </div>
        <div className="playback"><div className="playback-controls"><div className="play-buttons"><button className="icon-button" aria-label="Previous step" onClick={() => goToStep(index - 1)} disabled={index === 0}><ChevronLeft size={19}/></button><button className="play-button" aria-label={playing ? 'Pause' : 'Play'} onClick={() => { if (index === trace.steps.length - 1) setIndex(0); setPlaying((value) => !value); }}>{playing ? <Pause size={16} fill="currentColor"/> : <Play size={16} fill="currentColor"/>}</button><button className="icon-button" aria-label="Next step" onClick={() => goToStep(index + 1)} disabled={index === trace.steps.length - 1 || unansweredPrediction}><ChevronRight size={19}/></button></div><span className="step-count">Step <b>{index + 1}</b> <span>of {trace.steps.length}</span></span><select className="speed-select" aria-label="Playback speed" value={speed} onChange={(event) => setSpeed(Number(event.target.value))}><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option></select></div><div className="timeline-wrap"><input type="range" min="0" max={trace.steps.length - 1} value={index} aria-label="Trace timeline" onChange={(event) => goToStep(Number(event.target.value))}/><div className="timeline-meta"><span>START</span><span>COMPARISONS <i/></span><span>COMPLETE</span></div></div></div>
      </section>

      <section className={`panel inspector-panel ${tab === 'Variables' ? 'mobile-active' : ''}`}><div className="panel-heading"><div className="panel-title"><span className="panel-icon green"><Gauge size={14}/></span><b>Variables</b></div><span className="live-label"><i/> LIVE</span></div><div className="inspector-body"><div className="variable-group-label">LOOP STATE</div>{[['i', step.variables.i], ['j', step.variables.j], ['swapped', String(step.variables.swapped)]].map(([key, value]) => <div key={String(key)} className={`variable-row ${flash ? 'value-flash' : ''}`}><span><i className="var-indicator"/>{key}</span><strong>{String(value)}</strong></div>)}<div className="variable-group-label array-label">ARRAY STATE</div><div className="array-state">{step.array.map((value, position) => <span key={position} className={`${step.compared?.includes(position) ? 'compare' : ''} ${step.swapped?.includes(position) ? 'swap' : ''} ${step.sortedFrom !== undefined && position >= step.sortedFrom ? 'sorted' : ''}`}>{value}</span>)}</div><p className="inspector-note"><span className="live-dot"/> Values update as each step runs</p></div><div className="panel-foot"><span>3 variables tracked</span><span>Snapshot #{index + 1}</span></div></section>

      <section className={`panel output-panel ${tab === 'Output' ? 'mobile-active' : ''}`}><div className="panel-heading"><div className="panel-title"><span className="panel-icon amber"><Terminal size={14}/></span><b>Output</b></div><span className="help" title="Program output from the current trace"><CircleHelp size={15}/></span></div><div className="terminal-body"><div className="terminal-line"><span className="terminal-prompt">›</span><span className="terminal-muted">Program output appears here</span></div>{step.output && <pre>{step.output}</pre>}{!step.output && <span className="terminal-cursor"/>}</div></section>
    </div>
    <div className="keyboard-hints"><span><kbd>Space</kbd> play/pause</span><span><kbd>←</kbd> <kbd>→</kbd> step</span><span><kbd>R</kbd> reset</span><span><kbd>P</kbd> predict mode</span></div>
    {traceFinished && <FeedbackPrompt/>}{toast && <div className="toast"><Check size={15}/>{toast}</div>}
  </div>;
}

function ActivityIcon() { return <span className="activity-mark">▥</span>; }
function CallStackPanel({ frames, reduced }: { frames: NonNullable<Step['callStack']>; reduced: boolean }) {
  return <div className="call-stack-content" aria-label="Call stack frames">
    {!frames.length && <p className="call-stack-empty">No active calls</p>}
    <AnimatePresence initial={false}>
      {frames.map((frame, position) => <motion.div key={`${frame.fn}-${frame.args.n}`} layout initial={reduced ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 10 }} transition={{ duration: reduced ? 0 : .22 }} className={`call-stack-frame ${position === frames.length - 1 ? 'top-frame' : ''}`}>
        <span className="stack-frame-level">{position === frames.length - 1 ? 'TOP' : `FRAME ${position + 1}`}</span>
        <code>{frame.fn}({Object.entries(frame.args).map(([name, value]) => `${name} = ${value}`).join(', ')})</code>
        {frame.returned !== undefined && <span className="stack-return">returns {frame.returned}</span>}
      </motion.div>)}
    </AnimatePresence>
  </div>;
}
function CollectionPanel({ collection, reduced }: { collection: NonNullable<Step['collection']>; reduced: boolean }) {
  return <div className={`collection-visual collection-${collection.kind}`}>
    <p className="collection-action">{collection.action}</p>
    <div className={`collection-items ${collection.kind === 'stack' ? 'is-stack' : 'is-queue'}`} aria-label={`${collection.kind} values ${collection.values.join(', ')}`}>
      <AnimatePresence initial={false}>
        {collection.values.map((value, index) => {
          const frontOrTop = collection.kind === 'stack' ? index === collection.values.length - 1 : index === 0;
          return <motion.div key={`${value}-${index}`} layout initial={reduced ? false : { opacity: 0, scale: .9, y: collection.kind === 'stack' ? 8 : 0 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: .9, y: collection.kind === 'stack' ? 8 : 0 }} transition={{ duration: reduced ? 0 : .2 }} className={`collection-item ${frontOrTop ? 'first-item' : ''}`}><small>{frontOrTop ? (collection.kind === 'stack' ? 'TOP' : 'FRONT') : ''}</small><b>{value}</b></motion.div>;
        })}
      </AnimatePresence>
      {!collection.values.length && <span className="collection-empty">Empty</span>}
    </div>
    {collection.returned !== undefined && <p className="collection-return">{collection.kind === 'stack' ? 'Popped' : 'Dequeued'}: <b>{collection.returned}</b></p>}
  </div>;
}
function highlight(line: string) {
  const parts = line.split(/("[^"]*"|\b(?:int|bool|for|if|else|return|using|namespace|include|print|range|len|False|true|false|break)\b|\b\d+\b)/g);
  return parts.map((part, index) => {
    const className = part.startsWith('"') ? 'syntax-string' : /^\d+$/.test(part) ? 'syntax-number' : /^(int|bool|for|if|else|return|using|namespace|include|print|range|len|False|true|false|break)$/.test(part) ? 'syntax-keyword' : '';
    return <span className={className} key={index}>{part}</span>;
  });
}
