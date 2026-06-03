# 💰 Offline Budget Tracker

An offline-first Progressive Web App (PWA) for tracking expenses and budgets. Designed for low-connectivity regions — works completely without internet and syncs when online.

## Features

- **Offline-First**: All data stored locally in IndexedDB. Works without any internet connection.
- **PWA Installable**: Install on your phone or desktop — works like a native app.
- **Expense Tracking**: Log income and expenses with categories and dates.
- **Budget Management**: Set monthly spending limits per category with visual progress bars.
- **Reports & Charts**: Visual breakdown of spending by category with donut charts.
- **Background Sync**: Automatically syncs data when connection is restored.
- **Mobile-Optimized**: Responsive design built for mobile-first usage.
- **Naira (₦) Currency**: Default currency set to Nigerian Naira (easily customizable).

## Tech Stack

- **Vanilla JavaScript** — No frameworks, minimal bundle size, fast load times
- **IndexedDB** — Client-side database for offline storage
- **Service Worker** — Cache-first strategy for instant loads
- **Background Sync API** — Queue changes and sync when online
- **Canvas API** — Lightweight chart rendering without external libraries

## Getting Started

### Prerequisites

- Node.js (for development server)

### Installation

```bash
# Clone the repository
git clone https://github.com/Anothersamad/offline-budget-tracker.git
cd offline-budget-tracker

# Install dev dependencies
npm install

# Build (copies source files to public/)
npm run build

# Start development server
npm run dev
```

Then open http://localhost:3000 in your browser.

### Installing as PWA

1. Open the app in Chrome/Edge/Safari
2. Click "Install" in the browser prompt (or use the menu → "Add to Home Screen")
3. The app now works completely offline!

## Project Structure

```
offline-budget-tracker/
├── public/           # Served static files
│   ├── index.html    # Main HTML
│   ├── manifest.json # PWA manifest
│   ├── sw.js         # Service Worker
│   ├── css/app.css   # Styles
│   ├── js/           # Built JavaScript
│   └── icons/        # PWA icons
├── src/
│   ├── js/
│   │   ├── db.js     # IndexedDB wrapper
│   │   ├── sync.js   # Sync manager
│   │   ├── ui.js     # UI rendering
│   │   ├── chart.js  # Canvas charts
│   │   └── app.js    # Main controller
│   └── sw.js         # Service Worker source
├── build.js          # Build script
└── package.json
```

## How Offline Sync Works

1. All transactions are saved immediately to IndexedDB
2. Changes are queued in a sync queue
3. When online, queued changes are sent to the server (if configured)
4. If sync fails, changes remain queued and retry next time
5. Background Sync API triggers sync even when the app is closed

## Customization

### Changing Currency

Edit the currency symbol in `src/js/ui.js` — search for `₦` and replace with your preferred symbol.

### Adding a Backend

Set `SyncManager.syncEndpoint` in `src/js/sync.js` to your API URL. The sync queue sends a POST with all pending changes as JSON.

### Adding Categories

Edit the `categoryConfig` in `src/js/ui.js` and the `<select>` options in `public/index.html`.

## Browser Support

- Chrome 73+
- Firefox 44+
- Safari 11.1+
- Edge 79+

## License

MIT
