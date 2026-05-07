# Dominoes Scoring App - Implementation Plan

## Architecture
- Use a static web app with `index.html`, `styles.css`, and `script.js`.
- Manage tournament state (3 games, player rankings) and game state (rounds, scores) in JavaScript.
- Render the scoreboard, round entry form, and results with DOM updates.
- Store game history in memory during the session.

## Stack
- HTML for structure, forms, and scoreboard layout
- CSS for responsive layout, card-based design, and visual hierarchy
- JavaScript for state management, payout calculation, starting player rotation, and DOM updates

## Data Model
- `tournament`: { games: [], players: [] }
  - `games`: Array of 3 game objects
  - `players`: Array of 4 player objects with cumulative stats
- `currentGame`: { team1, team2, rounds: [], winner, status }
  - `team1`, `team2`: { players: [{name, initials}, ...], cumulativePoints: 0 }
  - `rounds`: Array of { winningTeam, points, startingPlayer, timestamp }
- `player`: { name, initials, team, gameScores: [], totalPoints: 0, totalPayout: 0 }
- Payouts are calculated only when `currentGame.winner` is determined after a team reaches or exceeds 100 points.
- `startingPlayerIndex`: 0-3, rotates counterclockwise after each round

## Phases
1. Setup and Initialization
   - Create HTML structure for tournament setup and game setup
   - Add team/player name input form
   - Initialize first starting player marker
2. Game Management
   - Design scoreboard display (team names, cumulative points, round history)
   - Implement round entry form (select winning team, enter points)
   - Add starting player rotation logic
3. Win Detection and Payout Calculation
   - Detect when a team reaches 100+ points
   - Calculate round count and payout tier ($8, $6, $4)
   - Display winner announcement and payouts
4. Multi-Game Tournament Logic
   - Allow 3 sequential games
   - Accumulate individual player points and payouts
   - Compute and generate final player rankings after game 3, including total points and total payouts
5. Polish and Accessibility
   - Apply responsive layout and visual design
   - Add input validation and error handling
   - Make the UI accessible with proper labels and semantics

## Technical Constraints
- No server; browser-only implementation.
- No external dependencies; use plain JavaScript and DOM APIs.
- All game state lives in memory (no persistence needed for this session).
- Starting player rotation is deterministic: Team1-P1 → Team1-P2 → Team2-P2 → Team2-P1 → loop.

## Success Criteria
- Teams can enter names and player initials before the tournament.
- The scoreboard correctly displays cumulative scores and round history.
- Starting player rotates and is displayed correctly.
- The app detects a winner when a team reaches 100+ points.
- Payouts are calculated correctly based on round wins.
- After 3 games, final player rankings are displayed by total points, including each player's total points and payout.
- The UI is usable and responsive on desktop and mobile.
