import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowRight, BookOpen, ChevronRight, Code2, LayoutDashboard, Menu, PanelLeftClose, PanelLeftOpen, Search, Settings, Sparkles, Trophy, X } from 'lucide-react';
import { Brand } from '../components/Brand';
import { useAppState } from './AppState';
import { Landing } from '../features/Landing';
import { Studio } from '../features/Studio';
import { bubbleTraces } from '../data/trace';
import { Dashboard, Learn, Challenges, Progress, SettingsPage, NotFound } from '../features/Pages';
import { FeedbackButton, FeedbackHost } from '../features/Feedback';

const nav = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/studio', label: 'Code Studio', icon: Code2 },
  { to: '/app/learn', label: 'Learn', icon: BookOpen },
  { to: '/app/challenges', label: 'Challenges', icon: Trophy },
  { to: '/app/progress', label: 'My Progress', icon: Activity },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];
const commands = [
  { label: 'Overview', path: '/app' }, { label: 'Code Studio', path: '/app/studio' },
  { label: 'Learn', path: '/app/learn' }, { label: 'Challenges', path: '/app/challenges' },
  { label: 'Progress', path: '/app/progress' }, { label: 'Settings', path: '/app/settings' },
  { label: 'Bubble Sort', path: '/app/studio', example: 'Bubble Sort' },
  { label: 'Linear Search', path: '/app/studio', example: 'Linear Search' },
];
type UserMenuAnchor = 'sidebar' | 'avatar' | null;

export function App() {
  const { state, dispatch } = useAppState();
  const profileName = state.profileName.trim();
  const profileInitial = profileName ? profileName.charAt(0).toUpperCase() : '?';
  const loc = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenu, setUserMenu] = useState<UserMenuAnchor>(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState('');
  const userMenuRef = useRef<HTMLDivElement>(null);
  const bubbleSteps = bubbleTraces.cpp.steps.length;
  const filteredCommands = useMemo(() => commands.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  const currentRoute = [...nav].sort((a, b) => b.to.length - a.to.length).find((item) => loc.pathname === item.to || loc.pathname.startsWith(item.to + '/'));

  useEffect(() => { setMobileOpen(false); setUserMenu(null); }, [loc.pathname]);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); setPaletteOpen(true); setQuery('');
      } else if (event.key === 'Escape') {
        setPaletteOpen(false); setUserMenu(null); setResetConfirm(false);
      } else if (event.altKey && event.key.toLowerCase() === 'b') {
        event.preventDefault(); dispatch({ type: 'toggle-sidebar' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch]);
  useEffect(() => {
    if (!userMenu) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!userMenuRef.current?.contains(event.target as Node)) setUserMenu(null);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, [userMenu]);

  const openCommand = (item: typeof commands[number]) => {
    if (item.example) dispatch({ type: 'set-example', value: item.example });
    setPaletteOpen(false); setQuery(''); navigate(item.path);
  };
  const resetDemo = () => { dispatch({ type: 'reset' }); setResetConfirm(false); setUserMenu(null); };
  const openBubbleSort = () => dispatch({ type: 'set-example', value: 'Bubble Sort' });

  return <FeedbackHost><Routes>
    <Route path="/" element={<Landing/>}/>
    <Route path="/app/*" element={<div className="app-shell">
      {mobileOpen && <button className="scrim" aria-label="Close menu" onClick={() => setMobileOpen(false)}/>}
      <aside className={`sidebar ${state.sidebarOpen ? '' : 'collapsed'} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-top"><NavLink to="/app" className="brand-link"><Brand/></NavLink><button className="icon-button collapse-btn" aria-label="Collapse sidebar" onClick={() => dispatch({ type: 'toggle-sidebar' })}><PanelLeftClose size={17}/></button><button className="icon-button mobile-close" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X size={18}/></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">{nav.map((item) => <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} title={!state.sidebarOpen ? item.label : undefined}><item.icon size={18}/><span>{item.label}</span></NavLink>)}</nav>
        <div className="sidebar-bottom">
          <FeedbackButton className="feedback-sidebar"/>
          {state.sidebarOpen && <NavLink to="/app/studio" onClick={openBubbleSort} className="next-up-card"><span className="next-up-icon"><Sparkles size={15}/></span><span><small>NEXT UP</small><strong>Bubble Sort</strong><em>Step {Math.min(state.bubbleStep + 1, bubbleSteps)} of {bubbleSteps}</em></span><ChevronRight size={15}/></NavLink>}
          <div className="profile"><div className="avatar">{profileInitial}</div><div className="profile-copy"><strong>{profileName || 'Your name'}</strong><small>Guest learner</small></div><button className="icon-button profile-more" aria-label="Open user menu" aria-expanded={userMenu === 'sidebar'} onClick={() => setUserMenu(userMenu === 'sidebar' ? null : 'sidebar')}>···</button></div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={19}/></button><button className="icon-button desktop-expand" aria-label="Expand sidebar" onClick={() => dispatch({ type: 'toggle-sidebar' })}><PanelLeftOpen size={17}/></button><span className="breadcrumb"><span>Workspace</span><ChevronRight size={14}/><b>{currentRoute?.label || 'Overview'}</b></span></div><div className="topbar-right"><button className="kbd-hint quick-find" onClick={() => { setPaletteOpen(true); setQuery(''); }}><kbd>⌘</kbd><kbd> K</kbd><span>Quick find</span></button><button className="avatar small avatar-button" aria-label="Open user menu" aria-expanded={userMenu === 'avatar'} onClick={() => setUserMenu(userMenu === 'avatar' ? null : 'avatar')}>{profileInitial}</button></div></header>
        <Routes><Route index element={<Dashboard/>}/><Route path="studio" element={<Studio/>}/><Route path="learn" element={<Learn/>}/><Route path="learn/:topic" element={<Learn/>}/><Route path="challenges" element={<Challenges/>}/><Route path="progress" element={<Progress/>}/><Route path="settings" element={<SettingsPage/>}/><Route path="*" element={<NotFound/>}/></Routes>
      </main>
      {userMenu && <div ref={userMenuRef} className={`user-menu-popup from-${userMenu}`} role="menu"><button role="menuitem" onClick={() => { setUserMenu(null); navigate('/app/settings'); }}><Settings size={14}/> Settings</button><button role="menuitem" onClick={() => { setUserMenu(null); setResetConfirm(true); }}><Sparkles size={14}/> Reset demo data</button></div>}
      {paletteOpen && <div className="command-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPaletteOpen(false); }}><section className="command-palette" role="dialog" aria-modal="true" aria-label="Quick find"><div className="command-input-wrap"><Search size={17}/><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && filteredCommands[0]) openCommand(filteredCommands[0]); }} placeholder="Search pages and examples…" aria-label="Search pages and examples"/><kbd>ESC</kbd></div><div className="command-list">{filteredCommands.length ? filteredCommands.map((item) => <button key={`${item.label}-${item.path}`} onClick={() => openCommand(item)}><span>{item.example ? <Code2 size={15}/> : <Search size={15}/>} {item.label}</span><ArrowRight size={14}/></button>) : <p>No matching pages or examples.</p>}</div><div className="command-foot"><span>Navigate to a page or open an example</span><span><kbd>↵</kbd> select <kbd>esc</kbd> close</span></div></section></div>}
      {resetConfirm && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setResetConfirm(false); }}><div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="menu-reset-heading"><button className="icon-button modal-close" aria-label="Close" onClick={() => setResetConfirm(false)}><X size={17}/></button><span className="modal-icon"><Sparkles size={19}/></span><h2 id="menu-reset-heading">Reset demo data?</h2><p>This clears the sample streak, completed problems, scores, activity, and saved Bubble Sort position.</p><div><button className="button button-ghost" onClick={() => setResetConfirm(false)}>Cancel</button><button className="button button-danger" onClick={resetDemo}>Reset demo data</button></div></div></div>}
    </div>}/>
    <Route path="*" element={<NotFound/>}/>
  </Routes></FeedbackHost>;
}
