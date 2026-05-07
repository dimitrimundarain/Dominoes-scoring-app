# Dominoes Scoring App

## Overview
Create a web-based dominoes scoring application for 4 players organized in 2 teams competing in a best-of-3 tournament. The app tracks points per round, enforces rotation of starting players, calculates payouts based on performance, and ranks all players by accumulated points across 3 games.

## Context
This is a scoring tool for a social dominoes game played by 4 people in 2 partnerships. Teams compete to reach 100 points first. The app manages round-by-round scoring, starting player rotation, payout calculation, and multi-game tournament ranking.

## Functional Requirements
1. Players can enter team names with player initials (e.g., "DIM-JOS" or "DI-JO" for two segments of 2-3 characters separated by "-"). Each segment may include letters or digits.
2. The app displays 2 teams with 2 players each.
3. The first round starting player is marked with an asterisk next to their player initials on the scoreboard.
4. A "Next starter" indicator shows which player will start the next round within the current game.
5. Players can enter the winning team and the points scored in each completed round.
6. The app displays a scoreboard showing:
   - Each team's cumulative points
   - Round-by-round point history
   - Current game progress
7. The app detects when a team reaches or exceeds 100 points and declares the game winner.
8. The app displays a congratulations message with the winning team name when a game ends.
9. After a game ends, users can start a new game (up to 3 games in the tournament).
10. The starting player rotates counterclockwise after each round within each game.
11. The app tracks individual player performance across all 3 games by accumulating each player's tournament total points and payout contributions based on their team's round results.
12. After all 3 games are complete, the app displays a final ranking of all 4 players sorted by total points, including each player's total individual points and total payout amount.
13. The app calculates and displays individual payouts based on team performance only after a team reaches or exceeds 100 points and wins the game:
    - $8 per person if the winning team wins every round before reaching 100 points
    - $6 per person if the opponent team wins only one round before the winning team reaches 100 points
    - $4 per person in all other scenarios

## Non-Functional Requirements
- The interface should be responsive on desktop and mobile.
- The app should provide immediate feedback for user actions.
- The app should be accessible with clear labels and readable contrast.
- Round results should be immutable once entered (no edit/delete).
- The implementation should use plain HTML, CSS, and JavaScript without external frameworks.

## User Stories
- As a team, I want to enter team names with player initials so the scoreboard reflects our identities.
- As a player, I want to see who starts each round so I know the turn order.
- As a player, I want the app to track points per round so I know the game progress.
- As a team captain, I want to know the payout for my team based on performance.
- As a tournament organizer, I want to see final rankings after 3 games so I can settle all payouts.

## Edge Cases
- Prevent starting a new game before a current game is completed.
- Prevent entering a round result if the team names are not filled in.
- Display a message if a round result would cause points to exceed a reasonable limit (e.g., single round over 60 points).
- Ensure the starting player rotates correctly counterclockwise (Team 1 Player 1 → Team 1 Player 2 → Team 2 Player 2 → Team 2 Player 1 → back to Team 1 Player 1).
- Clear all game state when starting a new tournament (3 fresh games).
