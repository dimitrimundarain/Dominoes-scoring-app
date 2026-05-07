const playerForm = document.getElementById('playerForm');
const setupCard = document.getElementById('setupCard');
const gameCard = document.getElementById('gameCard');
const boardElement = document.getElementById('board');
const statusBar = document.getElementById('statusBar');
const restartButton = document.getElementById('restartButton');

const winningPatterns = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

let board = Array(9).fill('');
let currentPlayer = null;
let playerOne = null;
let playerTwo = null;
let gameActive = false;

function createBoard() {
  boardElement.innerHTML = '';
  board.forEach((value, index) => {
    const cell = document.createElement('button');
    cell.className = 'cell';
    cell.type = 'button';
    cell.setAttribute('data-index', index);
    cell.setAttribute('aria-label', `Cell ${index + 1}`);
    cell.setAttribute('aria-disabled', value !== '');
    cell.textContent = value;
    cell.addEventListener('click', handleCellClick);
    boardElement.appendChild(cell);
  });
}

function updateStatus(message) {
  statusBar.textContent = message;
}

function switchPlayer() {
  currentPlayer = currentPlayer === playerOne ? playerTwo : playerOne;
}

function checkWinner() {
  return winningPatterns.find(pattern => {
    const [a, b, c] = pattern;
    return board[a] && board[a] === board[b] && board[a] === board[c];
  });
}

function highlightWinningCells(pattern) {
  pattern.forEach(index => {
    const cell = boardElement.querySelector(`[data-index="${index}"]`);
    if (cell) {
      cell.classList.add('winner');
    }
  });
}

function handleCellClick(event) {
  if (!gameActive) return;
  const index = Number(event.currentTarget.dataset.index);
  if (board[index]) return;

  board[index] = currentPlayer.symbol;
  createBoard();

  const winningPattern = checkWinner();
  if (winningPattern) {
    gameActive = false;
    highlightWinningCells(winningPattern);
    updateStatus(`Congratulations ${currentPlayer.name}! ${currentPlayer.symbol} wins!`);
    return;
  }

  if (board.every(cell => cell !== '')) {
    gameActive = false;
    updateStatus('It is a draw! Well played both players.');
    return;
  }

  switchPlayer();
  updateStatus(`Turn: ${currentPlayer.name} (${currentPlayer.symbol})`);
}

function startGame(event) {
  event.preventDefault();

  const playerOneName = document.getElementById('playerOneName').value.trim();
  const playerTwoName = document.getElementById('playerTwoName').value.trim();
  const chosenSymbol = document.querySelector('input[name="playerSymbol"]:checked').value;

  if (!playerOneName || !playerTwoName) {
    updateStatus('Please enter both player names.');
    return;
  }

  playerOne = {
    name: playerOneName,
    symbol: chosenSymbol,
  };

  playerTwo = {
    name: playerTwoName,
    symbol: chosenSymbol === 'X' ? 'O' : 'X',
  };

  currentPlayer = playerOne;
  board = Array(9).fill('');
  gameActive = true;
  setupCard.classList.add('hidden');
  gameCard.classList.remove('hidden');
  createBoard();
  updateStatus(`Turn: ${currentPlayer.name} (${currentPlayer.symbol})`);
}

function resetToSetup() {
  board = Array(9).fill('');
  gameActive = false;
  playerOne = null;
  playerTwo = null;
  currentPlayer = null;
  playerForm.reset();
  setupCard.classList.remove('hidden');
  gameCard.classList.add('hidden');
  updateStatus('');
}

playerForm.addEventListener('submit', startGame);
restartButton.addEventListener('click', resetToSetup);

createBoard();
