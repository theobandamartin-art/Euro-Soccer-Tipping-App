# Touchline — Euro Soccer Tipping App

A responsive, browser-based Euro football tipping pool. Make score predictions, track your picks, and see a sample leaderboard.

## Run it

Open `index.html` in a modern browser. No build step or dependencies are required. You can also serve the folder with any static web server.

## Features

- Responsive dashboard with match cards and tournament countdown
- Score predictions validated and saved in browser `localStorage`
- Tip completion progress and sample leaderboard
- Fixtures/leaderboard navigation, invite-link copy, and rules dialog
- Keyboard-friendly controls and accessible labels

## Demo data and limitations

Fixtures and leaderboard entries are illustrative sample data, not an official Euro 2028 schedule or live results. Tips are stored only in the current browser and are not shared across users. Replace the sample data in `app.js` and connect a backend/API for a real multi-user pool.

## Customize

- Edit the `matches` and `players` arrays in `app.js`.
- Change the tournament countdown target in `countdown()` in `app.js`.
- Adjust branding, colors, and layout in `index.html` and `styles.css`.
