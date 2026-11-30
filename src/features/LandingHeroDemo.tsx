import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Code2, Sparkles, Target } from 'lucide-react';
import { bubbleTraces } from '../data/trace';
import { TraceBadge } from '../components/TraceBadge';

const trace = bubbleTraces.cpp;
const firstComparisonIndex = trace.steps.findIndex((step) => step.compared);
const firstComparison = trace.steps[firstComparisonIndex];
const firstSwapIndex = trace.steps.findIndex((step, index) =>
  index > firstComparisonIndex &&
  step.swapped?.[0] === firstComparison.compared?.[0] &&
  step.swapped?.[1] === firstComparison.compared?.[1],
);

type DemoPhase = 'waiting' | 'hint' | 'resolved' | 'continuing' | 'complete';

export function LandingHeroDemo() {
  const [stepIndex, setStepIndex] = useState(firstComparisonIndex);
  const [attempts, setAttempts] = useState(0);
  const [phase, setPhase] = useState<DemoPhase>('waiting');
  const [predictionWasCorrect, setPredictionWasCorrect] = useState(false);
  const reducedMotion = useReducedMotion();
  const step = trace.steps[stepIndex];
  const compared = step.compared ?? step.swapped;
  const predictionOpen = phase === 'waiting' || phase === 'hint';

  const choosePrediction = (willSwap: boolean) => {
    if (willSwap) {
      setStepIndex(firstSwapIndex);
      setPredictionWasCorrect(true);
      setPhase('resolved');
      return;
    }

    if (attempts === 0) {
      setAttempts(1);
      setPhase('hint');
      return;
    }

    setStepIndex(firstSwapIndex);
    setPredictionWasCorrect(false);
    setPhase('resolved');
  };

  const advance = () => {
    const nextIndex = stepIndex + 1;
    if (nextIndex >= trace.steps.length) {
      setPhase('complete');
      return;
    }
    setStepIndex(nextIndex);
    setPhase('continuing');
  };

  const restart = () => {
    setStepIndex(firstComparisonIndex);
    setAttempts(0);
    setPredictionWasCorrect(false);
    setPhase('waiting');
  };

  const activeCodeLine = step.swapped ? 3 : step.compared ? 2 : 0;
  const codeLines = [
    'for (int i = 0; i < n - 1; i++) {',
    '  for (int j = 0; j < n-i-1; j++) {',
    '    if (arr[j] > arr[j + 1]) {',
    '      swap(arr[j], arr[j + 1]);',
    '    }',
    '  }',
    '}',
  ];

  return (
    <div className="hero-visual" id="showcase">
      <div className="visual-glow" />
      <div className="demo-window">
        <div className="demo-topbar">
          <div className="window-dots"><i /><i /><i /></div>
          <span><Code2 size={13} /> bubble_sort.cpp</span>
          <TraceBadge />
          <span className="demo-guided-label">GUIDED DEMO</span>
        </div>
        <div className="demo-body">
          <div className="demo-code">
            <div className="demo-code-head"><span>CODE</span><span className="code-lang">C++</span></div>
            {codeLines.map((line, index) => (
              <div key={line} className={`demo-line ${activeCodeLine === index ? 'active' : ''}`}>
                <small>{String(index + 8).padStart(2, '0')}</small>
                <code>{line}</code>
              </div>
            ))}
          </div>
          <div className="demo-vis">
            <div className="demo-vis-head">
              <span>VISUALIZER</span>
              <span className="trace-live"><i /> STEP BY STEP</span>
            </div>
            <div className="demo-bars" aria-label={`Array: ${step.array.join(', ')}`}>
              {step.array.map((value, index) => {
                const isCompared = compared?.includes(index) ?? false;
                return (
                  <motion.div
                    layout
                    key={value}
                    className={`demo-bar ${isCompared ? (predictionOpen ? 'predicting' : 'compare') : ''}`}
                    animate={{ height: value * 17 + 16 }}
                    transition={{
                      layout: { duration: reducedMotion ? 0 : 0.45, ease: 'easeInOut' },
                      height: { duration: reducedMotion ? 0 : 0.35 },
                    }}
                  >
                    <b>{value}</b>
                  </motion.div>
                );
              })}
            </div>
            <div className="demo-index">{step.array.map((_, index) => <span key={index}>[{index}]</span>)}</div>

            {predictionOpen ? (
              <div className="hero-prediction" aria-live="polite">
                <div className="hero-prediction-question">Do 5 and 2 swap?</div>
                {phase === 'hint' && <p className="hero-prediction-hint">Look again: is the left value bigger than the right?</p>}
                <div className="hero-prediction-actions">
                  <button className="button button-primary" onClick={() => choosePrediction(true)}>Swap</button>
                  <button className="button button-outline" onClick={() => choosePrediction(false)}>Don&apos;t swap</button>
                </div>
              </div>
            ) : (
              <>
                <div className={`demo-explainer ${phase === 'resolved' && predictionWasCorrect ? 'demo-explainer-success' : ''}`} aria-live="polite">
                  {phase === 'resolved' && predictionWasCorrect ? <Check size={12} /> : <Sparkles size={12} />}
                  <span>
                    {phase === 'resolved'
                      ? predictionWasCorrect
                        ? 'Nice, 5 is bigger than 2, so they swap'
                        : 'The correct choice is Swap: 5 is bigger than 2, so they swap.'
                      : phase === 'complete'
                        ? 'That’s one full trace. Want to run through it again?'
                        : step.explanation}
                  </span>
                </div>
                <div className="hero-demo-actions">
                  {phase === 'complete' ? (
                    <button className="button button-primary button-small" onClick={restart}>Restart demo</button>
                  ) : (
                    <button className="button button-primary button-small" onClick={advance}>
                      Next step <ArrowRight size={13} />
                    </button>
                  )}
                  {(phase === 'resolved' || phase === 'complete') && (
                    <Link className="hero-studio-link" to="/app/studio">Try more in Code Studio</Link>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
        <div className="demo-bottom">
          <span>STEP {stepIndex + 1} <i /> {trace.steps.length}</span>
          <div className="demo-progress"><i style={{ width: `${((stepIndex + 1) / trace.steps.length) * 100}%` }} /></div>
        </div>
      </div>
      <div className="float-note predict-float"><span><Target size={15} /></span><div><b>Predict first</b><small>What happens next?</small></div></div>
      <div className="float-note flow-float"><span><Check size={15} /></span><div><b>Then understand</b><small>One step at a time</small></div></div>
    </div>
  );
}
