/** @type {import('tailwindcss').Config} */
export default { content: ['./index.html', './src/**/*.{ts,tsx}'], theme: { extend: { colors: { ink: 'var(--bg)', panel: 'var(--surface)', violet: 'var(--violet)', cyan: 'var(--cyan)' }, fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], mono: ['JetBrains Mono', 'monospace'] } } }, plugins: [] };
