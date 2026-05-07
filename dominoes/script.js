const setupSection = document.getElementById('setupSection');
const gameSection = document.getElementById('gameSection');
const rankingSection = document.getElementById('rankingSection');
const setupForm = document.getElementById('setupForm');
const roundForm = document.getElementById('roundForm');
const resetTournamentButton = document.getElementById('resetTournamentButton');
const restartTournamentButton = document.getElementById('restartTournamentButton');
const resumeSavedButton = document.getElementById('resumeSavedButton');
const clearSavedButton = document.getElementById('clearSavedButton');
const setupError = document.getElementById('setupError');
const roundMessage = document.getElementById('roundMessage');
const pointsHint = document.getElementById('pointsHint');
const team1Title = document.getElementById('team1Title');
const team2Title = document.getElementById('team2Title');
const team1Score = document.getElementById('team1Score');
const team2Score = document.getElementById('team2Score');
const team1Players = document.getElementById('team1Players');
const team2Players = document.getElementById('team2Players');
const scoreTally = document.getElementById('scoreTally');
const resultCard = document.getElementById('gameResult');
const resultTitle = document.getElementById('resultTitle');
const resultSummary = document.getElementById('resultSummary');
const resultPayout = document.getElementById('resultPayout');
const nextGameButton = document.getElementById('nextGameButton');
const viewRankingButton = document.getElementById('viewRankingButton');
const gameNumberLabel = document.getElementById('gameNumberLabel');
const nextStarterLabel = document.getElementById('nextStarterLabel');
const gameScores = document.getElementById('gameScores');
const roundTeam1Label = document.getElementById('roundTeam1Label');
const roundTeam2Label = document.getElementById('roundTeam2Label');
const saveStatus = document.getElementById('saveStatus');
const savedGameBanner = document.getElementById('savedGameBanner');
const savedGameSummary = document.getElementById('savedGameSummary');

const roundPointsInput = document.getElementById('roundPoints');
const team1NameInput = document.getElementById('team1Name');
const team2NameInput = document.getElementById('team2Name');

const STORAGE_KEY = 'dominoesTournamentState';

let tournament = null;
let currentGame = null;

function getSavedSnapshot() {
  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);
    return rawValue ? JSON.parse(rawValue) : null;
  } catch (error) {
    return null;
  }
}

function formatSavedAt(isoValue) {
  if (!isoValue) {
    return 'unknown time';
  }

  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) {
    return 'unknown time';
  }

  return parsed.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function updateSaveBanner() {
  const snapshot = getSavedSnapshot();
  if (!snapshot || !snapshot.tournament || !snapshot.currentGame) {
    hideElement(savedGameBanner);
    return;
  }

  const gameNumber = (snapshot.tournament.currentGameIndex || 0) + 1;
  const roundCount = snapshot.currentGame.rounds?.length || 0;
  const savedAt = formatSavedAt(snapshot.savedAt);
  savedGameSummary.textContent = `Game ${gameNumber} is saved with ${roundCount} recorded round${roundCount === 1 ? '' : 's'} (last saved ${savedAt}).`;
  showElement(savedGameBanner);
}

function updateSaveStatus(message = '') {
  saveStatus.textContent = message;
}

function clearSavedTournament(showStatus = true) {
  window.localStorage.removeItem(STORAGE_KEY);
  updateSaveBanner();
  if (showStatus) {
    updateSaveStatus('Saved tournament cleared.');
  }
}

function persistState(view = 'game') {
  if (!tournament || !currentGame) {
    clearSavedTournament(false);
    return;
  }

  const snapshot = {
    tournament,
    currentGame,
    view,
    savedAt: new Date().toISOString(),
  };

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  const savedAt = formatSavedAt(snapshot.savedAt);
  updateSaveBanner();
  updateSaveStatus(`Saved ${view === 'ranking' ? 'final ranking' : 'tournament'} locally at ${savedAt}.`);
}

function restoreSavedTournament() {
  const snapshot = getSavedSnapshot();
  if (!snapshot || !snapshot.tournament || !snapshot.currentGame) {
    updateSaveBanner();
    return false;
  }

  tournament = snapshot.tournament;
  currentGame = snapshot.currentGame;

  hideElement(setupSection);
  hideElement(resultCard);

  if (snapshot.view === 'ranking') {
    showFinalRanking();
  } else {
    hideElement(rankingSection);
    showElement(gameSection);
    updateGameLabels();
    renderTeamPlayers();
    renderScoreTally();

    if (currentGame.winner) {
      const payout = computePayoutTier(currentGame.winner);
      showResult(currentGame.winner, payout);
    } else {
      roundForm.querySelector('button[type="submit"]').disabled = false;
      roundPointsInput.disabled = false;
    }
  }

  const savedAt = formatSavedAt(snapshot.savedAt);
  updateSaveStatus(`Saved tournament restored (last saved ${savedAt}).`);
  return true;
}

const playerOrderLabels = [
  'Team 1 player 1',
  'Team 1 player 2',
  'Team 2 player 2',
  'Team 2 player 1',
];

function validateTeamName(name) {
  const pattern = /^[A-Za-z0-9]{2,3}-[A-Za-z0-9]{2,3}$/;
  return pattern.test(name.trim());
}

function parseTeamName(name) {
  return name.trim().split('-');
}

function showElement(element) {
  element.classList.remove('hidden');
}

function hideElement(element) {
  element.classList.add('hidden');
}

function updateStarterLabels() {
  const team1Name = team1NameInput.value.trim();
  const team2Name = team2NameInput.value.trim();
  
  let team1Parts = ['___', '___'];
  let team2Parts = ['___', '___'];
  
  if (team1Name.includes('-')) {
    const parts = team1Name.split('-');
    team1Parts = [parts[0] || '___', parts[1] || '___'];
  } else if (team1Name.length > 0) {
    team1Parts = [team1Name, '___'];
  }
  
  if (team2Name.includes('-')) {
    const parts = team2Name.split('-');
    team2Parts = [parts[0] || '___', parts[1] || '___'];
  } else if (team2Name.length > 0) {
    team2Parts = [team2Name, '___'];
  }
  
  const selectedStarter = Number(document.querySelector('input[name="startingPlayer"]:checked').value);
  const labels = [
    `${team1Parts[0]}${selectedStarter === 0 ? ' *' : ''}`,
    `${team1Parts[1]}${selectedStarter === 1 ? ' *' : ''}`,
    `${team2Parts[1]}${selectedStarter === 2 ? ' *' : ''}`,
    `${team2Parts[0]}${selectedStarter === 3 ? ' *' : ''}`,
  ];
  
  for (let i = 0; i < 4; i++) {
    const element = document.getElementById(`starter${i}`);
    if (element) {
      element.textContent = labels[i];
    }
  }
}

const teamRotationConfig = [
  { team1: [0, 1], team2: [2, 3] },
  { team1: [0, 3], team2: [1, 2] },
  { team1: [0, 2], team2: [1, 3] },
];

function createPlayers(team1Name, team2Name) {
  const [t1p1, t1p2] = parseTeamName(team1Name);
  const [t2p1, t2p2] = parseTeamName(team2Name);
  return [
    { initials: t1p1, team: 1, totalPoints: 0, totalPayout: 0 },
    { initials: t1p2, team: 1, totalPoints: 0, totalPayout: 0 },
    { initials: t2p2, team: 2, totalPoints: 0, totalPayout: 0 },
    { initials: t2p1, team: 2, totalPoints: 0, totalPayout: 0 },
  ];
}

function getRotatedTeamNames(gameIndex) {
  const config = teamRotationConfig[gameIndex] || teamRotationConfig[0];
  const team1Name = config.team1.map(i => tournament.players[i].initials).join('-');
  const team2Name = gameIndex === 0
    ? [tournament.players[3].initials, tournament.players[2].initials].join('-')
    : config.team2.map(i => tournament.players[i].initials).join('-');
  return {
    team1Name,
    team2Name,
  };
}

function applyTeamRotation(gameIndex) {
  const config = teamRotationConfig[gameIndex] || teamRotationConfig[0];
  tournament.players.forEach((player, index) => {
    if (config.team1.includes(index)) {
      player.team = 1;
    } else {
      player.team = 2;
    }
  });
  const teamNames = getRotatedTeamNames(gameIndex);
  currentGame.team1Name = teamNames.team1Name;
  currentGame.team2Name = teamNames.team2Name;
  roundTeam1Label.textContent = currentGame.team1Name;
  roundTeam2Label.textContent = currentGame.team2Name;
}

function resetGameState() {
  tournament = null;
  currentGame = null;
  setupError.textContent = '';
  roundMessage.textContent = '';
  pointsHint.textContent = 'Enter the winning team\'s points for this round.';
  team1NameInput.value = '';
  team2NameInput.value = '';
  roundPointsInput.value = '';
  updateStarterLabels();
  hideElement(gameSection);
  hideElement(rankingSection);
  hideElement(resultCard);
  showElement(setupSection);
  clearSavedTournament(false);
  updateSaveStatus('');
}

function updateGameLabels() {
  gameNumberLabel.textContent = `Game ${tournament.currentGameIndex + 1} of 3`;
  nextStarterLabel.textContent = `Next starter: ${getPlayerDisplayName(currentGame.nextStarterIndex)}`;
  gameScores.textContent = `Score: ${currentGame.team1Points} - ${currentGame.team2Points}`;
  team1Title.textContent = `Team 1 • ${currentGame.team1Name}`;
  team2Title.textContent = `Team 2 • ${currentGame.team2Name}`;
  team1Score.textContent = currentGame.team1Points;
  team2Score.textContent = currentGame.team2Points;
}

function getPlayerDisplayName(index) {
  const player = tournament.players[index];
  return player ? `${player.initials}${currentGame.startingPlayerIndex === index ? ' *' : ''}` : '';
}

function renderTeamPlayers() {
  team1Players.innerHTML = '';
  team2Players.innerHTML = '';
  tournament.players.forEach((player, index) => {
    const li = document.createElement('li');
    li.textContent = `${player.initials}${currentGame.startingPlayerIndex === index ? ' *' : ''}`;
    const role = document.createElement('span');
    role.textContent = `Points: ${player.totalPoints}`;
    li.appendChild(role);
    if (player.team === 1) {
      team1Players.appendChild(li);
    } else {
      team2Players.appendChild(li);
    }
  });
}

function renderScoreTally() {
  scoreTally.innerHTML = '';
  if (currentGame.rounds.length === 0) {
    scoreTally.innerHTML = '<p>No rounds recorded yet.</p>';
    return;
  }

  let team1Cumulative = 0;
  let team2Cumulative = 0;

  // Calculate totals first
  currentGame.rounds.forEach((round) => {
    if (round.winningTeam === 1) {
      team1Cumulative += round.points;
    } else {
      team2Cumulative += round.points;
    }
  });
  
  // Create and append total row first
  const totalRow = document.createElement('div');
  totalRow.className = 'tally-row total-row';
  totalRow.innerHTML = `
    <div class="tally-header"><strong>Total</strong></div>
    <div class="tally-teams">
      <div class="tally-team">
        <div class="tally-team-name">${currentGame.team1Name}</div>
        <div class="tally-team-score-total">${team1Cumulative}</div>
      </div>
      <div class="tally-team">
        <div class="tally-team-name">${currentGame.team2Name}</div>
        <div class="tally-team-score-total">${team2Cumulative}</div>
      </div>
    </div>
  `;
  scoreTally.appendChild(totalRow);
  
  // Then add individual rounds
  team1Cumulative = 0;
  team2Cumulative = 0;
  const tallyRows = [];
  currentGame.rounds.forEach((round, index) => {
    if (round.winningTeam === 1) {
      team1Cumulative += round.points;
    } else {
      team2Cumulative += round.points;
    }
    
    const row = document.createElement('div');
    row.className = 'tally-row';
    row.innerHTML = `
      <div class="tally-header"><strong>Round ${index + 1}</strong></div>
      <div class="tally-teams">
        <div class="tally-team">
          <div class="tally-team-name">${currentGame.team1Name}</div>
          <div class="tally-team-score">+${round.winningTeam === 1 ? round.points : 0} = ${team1Cumulative}</div>
        </div>
        <div class="tally-team">
          <div class="tally-team-name">${currentGame.team2Name}</div>
          <div class="tally-team-score">+${round.winningTeam === 2 ? round.points : 0} = ${team2Cumulative}</div>
        </div>
      </div>
    `;
    tallyRows.push(row);
  });
  
  tallyRows.forEach(row => scoreTally.appendChild(row));
}

function updateNextStarter() {
  currentGame.nextStarterIndex = (currentGame.startingPlayerIndex + 1) % 4;
}

function computePayoutTier(winnerTeam) {
  const totalRounds = currentGame.rounds.length;
  const winnerRounds = currentGame.rounds.filter(r => r.winningTeam === winnerTeam).length;
  const loserRounds = totalRounds - winnerRounds;
  if (loserRounds === 0) return 8;
  if (loserRounds === 1) return 6;
  return 4;
}

function settleGame(winningTeam) {
  currentGame.winner = winningTeam;
  const payoutPerPlayer = computePayoutTier(winningTeam);
  const winningPlayers = tournament.players.filter(player => player.team === winningTeam);
  winningPlayers.forEach(player => {
    player.totalPayout += payoutPerPlayer;
  });
  winningPlayers.forEach(player => {
    const teamPoints = winningTeam === 1 ? currentGame.team1Points : currentGame.team2Points;
    player.totalPoints += teamPoints;
  });
  const losingTeam = winningTeam === 1 ? 2 : 1;
  const losingPlayers = tournament.players.filter(player => player.team === losingTeam);
  losingPlayers.forEach(player => {
    player.totalPayout -= payoutPerPlayer;
  });
  losingPlayers.forEach(player => {
    const losingPoints = winningTeam === 1 ? currentGame.team2Points : currentGame.team1Points;
    player.totalPoints += losingPoints;
  });
  showResult(winningTeam, payoutPerPlayer);
}

function showResult(winningTeam, payout) {
  const winnerTeamName = winningTeam === 1 ? currentGame.team1Name : currentGame.team2Name;
  resultTitle.textContent = `Congratulations ${winnerTeamName}!`;
  resultSummary.textContent = `Team ${winningTeam} reached ${winningTeam === 1 ? currentGame.team1Points : currentGame.team2Points} points and won Game ${tournament.currentGameIndex + 1}.`;
  resultPayout.innerHTML = `
    <p>Payout per player on winning team: <strong>$${payout}</strong></p>
    <p>Winning team: ${winnerTeamName}</p>
  `;
  showElement(resultCard);
  if (tournament.currentGameIndex < 2) {
    showElement(nextGameButton);
    hideElement(viewRankingButton);
  } else {
    showElement(viewRankingButton);
    hideElement(nextGameButton);
  }
  roundForm.querySelector('button[type="submit"]').disabled = true;
  roundPointsInput.disabled = true;
  persistState('game');
}

function showFinalRanking() {
  hideElement(setupSection);
  hideElement(gameSection);
  showElement(rankingSection);
  
  if (!tournament.overallBonusApplied) {
    // Apply overall winner bonus: +$10 × 3 other players
    const overallWinner = [...tournament.players].reduce((prev, current) => 
      current.totalPayout > prev.totalPayout ? current : prev
    );
    overallWinner.totalPayout += 30;
    tournament.players
      .filter(player => player.initials !== overallWinner.initials)
      .forEach(player => {
        player.totalPayout -= 10;
      });
    tournament.overallBonusApplied = true;
  }
  
  const rankingList = document.getElementById('rankingList');
  rankingList.innerHTML = '';
  const sortedPlayers = [...tournament.players].sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    return b.totalPayout - a.totalPayout;
  });
  sortedPlayers.forEach((player, index) => {
    const item = document.createElement('div');
    item.className = 'ranking-item';
    item.innerHTML = `
      <div class="rank-row">
        <div><span class="rank-badge">${index + 1}</span><strong>${player.initials}</strong></div>
      </div>
      <p>Total Points: ${player.totalPoints}</p>
      <p>Total Payout: $${player.totalPayout}</p>
    `;
    rankingList.appendChild(item);
  });

  persistState('ranking');
}

function startNewGame() {
  currentGame.team1Points = 0;
  currentGame.team2Points = 0;
  currentGame.rounds = [];
  currentGame.winner = null;
  currentGame.startingPlayerIndex = currentGame.nextStarterIndex;
  updateNextStarter();
  roundPointsInput.value = '';
  roundPointsInput.disabled = false;
  roundMessage.textContent = '';
  roundForm.querySelector('button[type="submit"]').disabled = false;
  hideElement(resultCard);
  updateGameLabels();
  renderTeamPlayers();
  renderScoreTally();
}

function beginTournament(team1Name, team2Name, startingPlayerIndex) {
  const players = createPlayers(team1Name, team2Name);
  tournament = {
    currentGameIndex: 0,
    players,
    overallBonusApplied: false,
  };
  currentGame = {
    team1Name,
    team2Name,
    team1Points: 0,
    team2Points: 0,
    rounds: [],
    winner: null,
    startingPlayerIndex,
    nextStarterIndex: (startingPlayerIndex + 1) % 4,
  };
  showElement(gameSection);
  hideElement(setupSection);
  hideElement(rankingSection);
  roundPointsInput.disabled = false;
  roundForm.querySelector('button[type="submit"]').disabled = false;
  applyTeamRotation(tournament.currentGameIndex);
  updateGameLabels();
  renderTeamPlayers();
  renderScoreTally();
  persistState('game');
}

setupForm.addEventListener('submit', event => {
  event.preventDefault();
  setupError.textContent = '';
  const team1Name = team1NameInput.value.trim();
  const team2Name = team2NameInput.value.trim();
  if (!validateTeamName(team1Name) || !validateTeamName(team2Name)) {
    setupError.textContent = 'Team names must each be two 2-3 character initials separated by a hyphen.';
    return;
  }
  const startingPlayer = Number(document.querySelector('input[name="startingPlayer"]:checked').value);
  beginTournament(team1Name, team2Name, startingPlayer);
});

roundForm.addEventListener('submit', event => {
  event.preventDefault();
  if (currentGame.winner) return;
  const winningTeam = Number(document.querySelector('input[name="winningTeam"]:checked').value);
  const points = Number(roundPointsInput.value);
  roundMessage.textContent = '';
  if (!points || points < 1) {
    roundMessage.textContent = 'Enter a valid point value greater than 0.';
    return;
  }
  if (points > 60) {
    pointsHint.textContent = 'High score entered. Confirm this value is correct.';
  } else {
    pointsHint.textContent = 'Enter the winning team\'s points for this round.';
  }
  const round = {
    startingPlayerIndex: currentGame.startingPlayerIndex,
    winningTeam,
    points,
  };
  currentGame.rounds.push(round);
  if (winningTeam === 1) {
    currentGame.team1Points += points;
  } else {
    currentGame.team2Points += points;
  }
  roundPointsInput.value = '';
  renderScoreTally();
  currentGame.startingPlayerIndex = currentGame.nextStarterIndex;
  updateNextStarter();
  updateGameLabels();
  renderTeamPlayers();
  persistState('game');
  if (currentGame.team1Points >= 100 || currentGame.team2Points >= 100) {
    const winnerTeam = currentGame.team1Points >= 100 ? 1 : 2;
    settleGame(winnerTeam);
  }
});

nextGameButton.addEventListener('click', () => {
  tournament.currentGameIndex += 1;
  currentGame = {
    team1Name: currentGame.team1Name,
    team2Name: currentGame.team2Name,
    team1Points: 0,
    team2Points: 0,
    rounds: [],
    winner: null,
    startingPlayerIndex: currentGame.nextStarterIndex,
    nextStarterIndex: (currentGame.nextStarterIndex + 1) % 4,
  };
  applyTeamRotation(tournament.currentGameIndex);
  updateGameLabels();
  renderTeamPlayers();
  renderScoreTally();
  hideElement(resultCard);
  roundForm.querySelector('button[type="submit"]').disabled = false;
  roundPointsInput.disabled = false;
  roundPointsInput.value = '';
  roundMessage.textContent = '';
  persistState('game');
});

viewRankingButton.addEventListener('click', () => {
  showFinalRanking();
});

resetTournamentButton.addEventListener('click', resetGameState);
restartTournamentButton.addEventListener('click', resetGameState);
resumeSavedButton.addEventListener('click', restoreSavedTournament);
clearSavedButton.addEventListener('click', () => {
  clearSavedTournament();
});

team1NameInput.addEventListener('input', updateStarterLabels);
team2NameInput.addEventListener('input', updateStarterLabels);

const starterRadios = document.querySelectorAll('input[name="startingPlayer"]');
starterRadios.forEach(radio => {
  radio.addEventListener('change', updateStarterLabels);
});

updateStarterLabels();
if (!restoreSavedTournament()) {
  updateSaveBanner();
}
