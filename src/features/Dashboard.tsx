import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Code2, Flame, Gauge, Layers, Search, Sparkles, Trophy } from 'lucide-react';
import { bubbleTraces } from '../data/trace';
import { useAppState } from '../app/AppState';

export function DemoBadge() {
  return <span className="demo-badge" title="Sample data for this prototype. Your real progress will replace it.">Demo data</span>;
}

export function Dashboard() {
  const { state, dispatch } = useAppState();
  const accuracy = state.predictions ? Math.round(state.predictionCorrect / state.predictions * 100) : 0;
  const bubbleSteps = bubbleTraces.cpp.steps.length;
  const openBubbleSort = () => dispatch({ type: 'set-example', value: 'Bubble Sort' });
  const lastSunday = new Date();
  lastSunday.setDate(lastSunday.getDate() - ((lastSunday.getDay() + 6) % 7) - 1);
  const activity = Array.from({ length: 84 }, (_, index) => {
    const date = new Date(lastSunday);
    date.setDate(lastSunday.getDate() - (83 - index));
    const count = state.heatmap[index] ?? 0;
    const label = date.toLocaleDateString('en', { month: 'short', day: 'numeric' });
    return { count, title: `${count} ${count === 1 ? 'session' : 'sessions'} on ${label}` };
  });

  return <div className="page">
    <div className="page-heading dashboard-heading">
      <div><div className="eyebrow">YOUR WORKSPACE</div><h1><span>Good morning, Alex</span><Sparkles size={17} className="heading-wave" aria-hidden="true"/></h1><p>Small steps add up. Ready to learn something new?</p></div>
      <Link to="/app/studio" onClick={openBubbleSort} className="button button-primary"><Code2 size={16}/> Start Visualizing <ArrowRight size={15}/></Link>
    </div>
    <div className="dashboard-banner"><div className="banner-copy"><span className="banner-label"><Sparkles size={13}/> PICK UP WHERE YOU LEFT OFF</span><h2>See how sorting <span>comes together.</span></h2><p>Make a prediction at every comparison in Bubble Sort.</p><Link to="/app/studio" onClick={openBubbleSort} className="button button-primary button-small">Continue learning <ArrowRight size={14}/></Link></div><div className="banner-art"><div className="banner-line"><span>if (arr[j] &gt; arr[j + 1])</span><i><Check size={12}/></i></div><div className="banner-bars">{[38,24,57,28,72].map((v,i)=><i key={i} style={{height:v}} className={i===3?'sort-active':''}/>)}</div><span className="banner-glow"/></div></div>
    {state.demoData && <div className="stats-demo-line"><DemoBadge/></div>}
    <div className="metric-grid"><Metric icon={<Flame size={16}/>} label="CURRENT STREAK" value={`${state.streak} days`} note="You’re on a roll" tone="amber"/><Metric icon={<Trophy size={16}/>} label="PROBLEMS COMPLETED" value={String(state.completed)} note="Keep building" tone="violet"/><Metric icon={<Gauge size={16}/>} label="PREDICTION SCORE" value={`${accuracy}%`} note="From your predictions" tone="cyan"/><Metric icon={<Layers size={16}/>} label="CONCEPTS EXPLORED" value={`${state.visited.length} / 9`} note="Keep exploring" tone="green"/></div>
    <div className="dashboard-lower"><section className="panel recent-panel"><div className="panel-heading"><div><h3>Jump back in</h3><p>Your recent learning activity</p></div><Link to="/app/progress" className="text-link small-link">View progress <ArrowRight size={13}/></Link></div>{state.demoData?<><div className="recent-row"><span className="recent-art bubble-art"><i/><i/><i/><i/></span><span className="recent-copy"><b>Bubble Sort</b><small>Code Studio <i/> Last opened today</small></span><span className="recent-progress"><i style={{width:'64%'}}/></span><b className="recent-percent">64%</b><Link to="/app/studio" onClick={openBubbleSort} aria-label="Continue Bubble Sort" className="round-arrow"><ArrowRight size={15}/></Link></div><div className="recent-row"><span className="recent-art loop-art"><Code2 size={18}/></span><span className="recent-copy"><b>Loop basics</b><small>Learn <i/> Yesterday</small></span><span className="recent-progress"><i style={{width:'32%'}}/></span><b className="recent-percent">32%</b><Link to="/app/learn/loops" aria-label="Continue loop basics" className="round-arrow"><ArrowRight size={15}/></Link></div><div className="recent-row"><span className="recent-art search-art"><Search size={18}/></span><span className="recent-copy"><b>Find the target</b><small>Challenge <i/> 2 days ago</small></span><span className="recent-progress"><i style={{width:'100%'}}/></span><b className="recent-percent">Done</b><Link to="/app/challenges" aria-label="Open challenges" className="round-arrow"><ArrowRight size={15}/></Link></div></>:<div className="recent-empty"><p>Your recent sessions will show up here.</p><Link to="/app/studio" onClick={openBubbleSort}>Start a trace <ArrowRight size={13}/></Link></div>}</section>
    <section className="panel activity-panel"><div className="panel-heading"><div><h3>Your activity</h3><p>A little progress, often</p></div><span className="activity-year">12 weeks</span></div><div className="heatmap"><div className="heat-labels">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=><span key={day}>{day}</span>)}</div><div className="heatmap-scroll"><div className="heat-grid">{activity.map((cell,i)=><i key={i} title={cell.title} aria-label={cell.title} className={`level-${cell.count===0?0:cell.count===1?1:cell.count===2?2:3}`}/>)}</div></div></div><div className="heat-legend"><span>Less</span>{[0,1,2,3].map(i=><i key={i} className={`level-${i}`}/>)}<span>More</span></div><p className="activity-foot">{state.demoData?'Sample activity for this prototype.':state.heatmap.some(Boolean)?'Your recent practice is adding up.':'Your activity will appear here as you practice.'}</p></section></div>
    <span className="sr-only">Bubble Sort walkthrough has {bubbleSteps} steps. Your saved position is {state.bubbleStep + 1}.</span>
  </div>;
}

function Metric({icon,label,value,note,tone}:{icon:ReactNode;label:string;value:string;note:string;tone:string}) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}>{icon}</div><span className="metric-label">{label}</span><b className="metric-value">{value}</b><span className="metric-note">{note}</span></div>;
}
