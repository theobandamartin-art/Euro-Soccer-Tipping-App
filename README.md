# Touchline — Football Tipping App

A responsive browser-based tipping app for the English Premier League, Serie A, La Liga, Ligue 1, and Bundesliga. Match fixtures and final scores are fetched from ESPN's public soccer scoreboard endpoints.

## Run it

Serve the repository as a static site or open `index.html` in a modern browser. No build step or API key is required. Network access is needed to load ESPN data. (Some browsers restrict network requests when a page is opened directly as a `file://` URL, so using a local static server is recommended.)

## Features

- Select any of the five leagues
- Load a chosen seven-day fixture window and navigate dates
- Filter upcoming matches, live matches, and completed results
- Enter and save score tips before a match starts; tips lock at kick-off
- Automatically award 3 points for an exact score and 1 point for the correct result
- Refresh fixtures and results automatically every five minutes
- Store your tips in browser `localStorage`

## Data source and limitations

The app calls ESPN's public, undocumented endpoints directly from the browser:

- Premier League: `eng.1`
- Serie A: `ita.1`
- La Liga: `esp.1`
- Ligue 1: `fra.1`
- Bundesliga: `ger.1`

These endpoints are unofficial and unsupported by ESPN, and may change, be rate-limited, or become unavailable. No API key is used. Network/CORS behavior may vary. Fixtures and results are therefore only as current and complete as the data ESPN returns.

This version is a single-browser app: tips and the displayed personal points are not shared with other users. There is no account system, server database, invitation pool, or globally shared leaderboard yet. ESPN data is used for fixtures and completed match scores; the app does not import odds or predictions.

## Customize

League codes and API setup are in `app.js`; visual design is in `index.html` and `styles.css`.
