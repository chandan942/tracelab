# TraceLab

TraceLab is an interactive coding education app that helps beginners understand program flow by stepping through visual traces. Make a prediction, follow each line as it runs, and see how values change.

**Live app:** [tracelab-code-studio.embarko.app](https://tracelab-code-studio.embarko.app)

## Features

- Visual code traces with step-by-step controls
- Interactive Code Studio examples for Bubble Sort, Selection Sort, Binary Search, and factorial recursion
- Learning pages, coding challenges, and a progress dashboard
- Responsive interface with reduced-motion support
- Optional feedback form integration

## Getting started

### Requirements

- Node.js 18 or later
- npm

### Install and run

```bash
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

## Available scripts

```bash
npm run dev      # Start the development server
npm run build    # Type-check and create a production build in dist/
npm run preview  # Preview the production build locally
npm test         # Run the Vitest test suite
```

## Feedback setup

Feedback delivery is optional. To connect a receiver, create a `.env.local` file in the project root and set:

```dotenv
VITE_FEEDBACK_ENDPOINT=https://your-domain.example/api/feedback
```

The receiver should accept a JSON `POST` request and return a 2xx response after accepting the feedback. Restart the development server after changing the value. For deployment, set the variable in the build environment and rebuild the app. Never put secrets in `VITE_` variables; they are included in client-side assets.

See [docs/FEEDBACK.md](docs/FEEDBACK.md) for request details and fallback behavior.
