# Dominoes Scoring App - Task List

## Phase 1: Setup and Initialization
- `DOM-1` Create the feature folder and initial project files: `index.html`, `styles.css`, `script.js`.
- `DOM-2` Build the tournament setup form to enter team names and player initials (2 players per team).
- `DOM-3` Add form validation to ensure all team names and initials are filled before starting the tournament and match the required 2-3 character segment format per player (letters or digits) separated by a hyphen.
- `DOM-4` Implement the data structures for tournament, games, teams, and players.
- `DOM-5` Initialize the first game and mark the first starting player with an asterisk.

## Phase 2: Game Management and Scoreboard
- `DOM-6` Create the game scoreboard layout showing both teams, cumulative points, current game number, and "Next starter" indicator.
- `DOM-7` Implement the round entry form (select winning team and enter points).
- `DOM-8` Add JavaScript logic to record each round (winning team, points, starting player).
- `DOM-9` Update the scoreboard display after each round is entered.
- `DOM-10` Implement the counterclockwise starting player rotation logic (Team1-P1 → Team1-P2 → Team2-P2 → Team2-P1 → loop).
- `DOM-11` Add input validation for round points (warn if suspiciously high, e.g., >60).
- `DOM-11a` Add a visible label for the current game number, such as "Game 1 of 3", in the scoreboard or header.
- `DOM-11b` Enforce immutability of completed round results by locking entered round entries and preventing edits or deletions.

## Phase 3: Win Detection and Payout Calculation
- `DOM-12` Implement win detection when a team reaches 100+ cumulative points.
- `DOM-13` Calculate the number of rounds won by each team in the completed game.
- `DOM-14` Calculate payout tier based on round wins ($8, $6, or $4 per player).
- `DOM-15` Display the winner announcement with team name and individual payouts.
- `DOM-16` Store the completed game results and individual player statistics.

## Phase 4: Multi-Game Tournament Logic
- `DOM-17` Implement the ability to start a new game (games 2 and 3) after the first game completes.
- `DOM-18` Track cumulative points and payouts for each individual player across all games.
- `DOM-19` After game 3 completes, compute each player’s total tournament points, total payout, and placement.
- `DOM-20` Design and implement the final ranking UI component to display each player’s name, total points, total payout, and rank order.
- `DOM-21` Use the final ranking UI to present the completed tournament standings after game 3.
- `DOM-22` Provide an option to reset and start a new tournament.

## Phase 5: Polish and Accessibility
- `DOM-23` Apply responsive CSS styling for desktop and mobile layouts.
- `DOM-24` Add visual hierarchy, clear labels, and readable contrast throughout the app.
- `DOM-25` Implement keyboard navigation and accessible form labels.
- `DOM-26` Test form inputs, round entry, starting player rotation, and payout calculations.
- `DOM-27` Test the full tournament flow for 3 games and final ranking.
