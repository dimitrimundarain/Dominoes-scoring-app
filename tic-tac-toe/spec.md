# Tic-Tac-Toe Game

## Overview
Create a web-based tic-tac-toe game for two players. The game should allow both players to enter their names, choose whether they play as naughts (O) or crosses (X), and take turns placing their symbol on a 3x3 grid.

## Context
This is a local browser-based game for two players on the same device. No network or multiplayer server is required. The game should be accessible and responsive across desktop and mobile screens.

## Functional Requirements
1. Players can enter their names before the game starts.
2. Players can choose whether they play as O or X.
3. The second player is assigned the opposite symbol automatically.
4. The game displays a 3x3 grid of empty cells at the start.
5. Players take turns clicking an empty cell to place their symbol.
6. The game enforces turn order and prevents placing a symbol in an occupied cell.
7. The game detects a win when a player has three of their symbols in a row, column, or diagonal.
8. The game detects a draw when all cells are filled and no player has won.
9. The game congratulates the winner and displays the winning player name and symbol.
10. The game provides an option to restart and play again from the beginning.

## Non-Functional Requirements
- The interface should be responsive on both desktop and mobile.
- The game should provide immediate feedback for user actions.
- The game should be accessible with clear labels and readable visual contrast.
- The implementation should use plain HTML, CSS, and JavaScript without external frameworks.

## User Stories
- As a player, I want to enter my name so the game can address me personally.
- As a player, I want to choose O or X so I can play with my preferred symbol.
- As a player, I want to see whose turn it is so I know when to make a move.
- As a player, I want the game to announce the winner so I know who won.
- As a player, I want to restart the game so I can play again.

## Edge Cases
- Prevent a player from placing a symbol on a cell that is already occupied.
- Handle the case where all cells are filled but there is no winner (draw).
- Ensure players cannot change their symbol after the game starts.
- Allow restart at any point to reset the board and game state.
