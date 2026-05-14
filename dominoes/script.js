const setupSection = document.getElementById('setupSection');
const gameSection = document.getElementById('gameSection');
const rankingSection = document.getElementById('rankingSection');
const setupForm = document.getElementById('setupForm');
const roundForm = document.getElementById('roundForm');
const roundSubmitButton = roundForm.querySelector('button[type="submit"]');
const cancelRoundEditButton = document.getElementById('cancelRoundEditButton');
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
const toggleCorrectionModeButton = document.getElementById('toggleCorrectionModeButton');
const secondGameOrderBox = document.getElementById('secondGameOrderBox');
const secondGameOrderSummary = document.getElementById('secondGameOrderSummary');
const toggleSecondGameOrderButton = document.getElementById('toggleSecondGameOrderButton');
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
const playerNameInput = document.getElementById('playerNameInput');
const addPlayerButton = document.getElementById('addPlayerButton');
const clearPlayersButton = document.getElementById('clearPlayersButton');
const playerPoolMessage = document.getElementById('playerPoolMessage');
const playerPoolList = document.getElementById('playerPoolList');

const roundPointsInput = document.getElementById('roundPoints');
const team1NameInput = document.getElementById('team1Name');
const team2NameInput = document.getElementById('team2Name');

const STORAGE_KEY = 'dominoesTournamentState';
const PLAYER_POOL_STORAGE_KEY = 'dominoesPlayerPool';

let tournament = null;
let currentGame = null;
let playerPool = [];
let playerSelections = {};
let editingRoundIndex = null;
let correctionModeActive = false;
let dragState = {
  active: false,
  pointerId: null,
  draggedPlayerId: null,
};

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
  if (!tournament.secondGameOrderChoice) {
    tournament.secondGameOrderChoice = 'A';
  }
  if (!currentGame.settlementSnapshot) {
    currentGame.settlementSnapshot = null;
  }
  correctionModeActive = false;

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

const gameOneRotation = { team1: [0, 1], team2: [2, 3] };
const gameTwoOptionA = { team1: [0, 3], team2: [1, 2] };
const gameTwoOptionB = { team1: [0, 2], team2: [1, 3] };

function validateTeamName(name) {
  const pattern = /^[A-Za-z0-9]{2,3}-[A-Za-z0-9]{2,3}$/;
  return pattern.test(name.trim());
}

function makePlayerId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function deriveInitials(playerName) {
  const cleaned = playerName.replace(/[^A-Za-z0-9 ]/g, ' ').trim();
  if (!cleaned) {
    return '';
  }

  const parts = cleaned.split(/\s+/).filter(Boolean);
  let initials = parts.map(part => part[0]).join('').toUpperCase();

  if (initials.length < 2) {
    initials = cleaned.replace(/\s+/g, '').slice(0, 3).toUpperCase();
  }

  if (initials.length > 3) {
    initials = initials.slice(0, 3);
  }

  if (initials.length < 2) {
    return '';
  }

  return initials;
}

function loadPlayerPool() {
  try {
    const rawValue = window.localStorage.getItem(PLAYER_POOL_STORAGE_KEY);
    const parsed = rawValue ? JSON.parse(rawValue) : [];
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(player => player && player.id && player.name && player.initials);
  } catch (error) {
    return [];
  }
}

function savePlayerPool() {
  window.localStorage.setItem(PLAYER_POOL_STORAGE_KEY, JSON.stringify(playerPool));
}

function setPlayerPoolMessage(message, isError = false) {
  playerPoolMessage.textContent = message;
  playerPoolMessage.classList.toggle('error-message', isError);
  playerPoolMessage.classList.toggle('info-message', !isError);
}

function captureSelectionsFromDom() {
  const rows = [...playerPoolList.querySelectorAll('.player-row')];
  const nextSelections = {};

  rows.forEach(row => {
    const playerId = row.dataset.playerId;
    const selectedInput = row.querySelector('.player-select');
    const teamOneInput = row.querySelector('.team-one-select');
    if (!playerId || !selectedInput || !teamOneInput) {
      return;
    }
    nextSelections[playerId] = {
      selected: selectedInput.checked,
      teamOne: selectedInput.checked ? teamOneInput.checked : false,
    };
  });

  playerSelections = nextSelections;
}

function getDefaultSelection(index) {
  return {
    selected: index < 4,
    teamOne: index < 2,
  };
}

function getPlayerSelections() {
  const rows = [...playerPoolList.querySelectorAll('.player-row')];
  return rows
    .filter(row => row.querySelector('.player-select').checked)
    .map(row => ({
      id: row.dataset.playerId,
      teamOne: row.querySelector('.team-one-select').checked,
    }));
}

function autoBuildTeamsFromSelections(showFeedback = true) {
  const selected = getPlayerSelections();

  if (selected.length === 0) {
    if (showFeedback) {
      setPlayerPoolMessage('Select 4 players to auto-create teams.');
    }
    return;
  }

  if (selected.length !== 4) {
    if (showFeedback) {
      setPlayerPoolMessage('Select exactly 4 players to auto-create teams.', true);
    }
    return;
  }

  const teamOneIds = selected.filter(selection => selection.teamOne).map(selection => selection.id);
  if (teamOneIds.length !== 2) {
    if (showFeedback) {
      setPlayerPoolMessage('Mark exactly 2 selected players as Team 1.', true);
    }
    return;
  }

  const byId = new Map(playerPool.map(player => [player.id, player]));
  const teamOnePlayers = selected
    .filter(selection => selection.teamOne)
    .map(selection => byId.get(selection.id));
  const teamTwoPlayers = selected
    .filter(selection => !selection.teamOne)
    .map(selection => byId.get(selection.id));

  const team1Value = teamOnePlayers.map(player => player.initials).join('-');
  const team2Value = teamTwoPlayers.map(player => player.initials).join('-');

  if (!validateTeamName(team1Value) || !validateTeamName(team2Value)) {
    if (showFeedback) {
      setPlayerPoolMessage('Could not build valid team initials. Please check selected players.', true);
    }
    return;
  }

  team1NameInput.value = team1Value;
  team2NameInput.value = team2Value;
  updateStarterLabels();

  if (showFeedback) {
    setPlayerPoolMessage(`Teams generated: ${team1Value} vs ${team2Value}.`);
  }
}

function renderPlayerPool() {
  playerPoolList.innerHTML = '';

  if (playerPool.length === 0) {
    playerPoolList.innerHTML = '<p class="player-pool-empty">No saved players yet.</p>';
    setPlayerPoolMessage('Add players, then select 4 to build teams.');
    return;
  }

  playerPool.forEach((player, index) => {
    const row = document.createElement('div');
    row.className = 'player-row';
    row.dataset.playerId = player.id;
    row.innerHTML = `
      <button type="button" class="drag-handle" aria-label="Reorder ${player.name}" title="Drag to reorder">::</button>
      <label>
        <input type="checkbox" class="player-select" aria-label="Select ${player.name}" />
        Use
      </label>
      <div class="player-meta">
        <span class="player-name">${player.name}</span>
        <span class="player-initials">Initials: ${player.initials}</span>
      </div>
      <label>
        <input type="checkbox" class="team-one-select" aria-label="Set ${player.name} as Team 1" />
        Team 1
      </label>
      <button type="button" class="remove-player-button" data-remove-player="${player.id}">Remove</button>
    `;

    const selectInput = row.querySelector('.player-select');
    const teamOneInput = row.querySelector('.team-one-select');

    const savedSelection = playerSelections[player.id] || getDefaultSelection(index);
    selectInput.checked = !!savedSelection.selected;
    teamOneInput.checked = !!savedSelection.teamOne && !!savedSelection.selected;

    teamOneInput.disabled = !selectInput.checked;
    playerPoolList.appendChild(row);
  });

  autoBuildTeamsFromSelections(false);
}

function clearDragMarkers() {
  const rows = [...playerPoolList.querySelectorAll('.player-row')];
  rows.forEach(row => {
    row.classList.remove('dragging-row', 'drop-before', 'drop-after');
  });
}

function movePlayerInPool(draggedId, targetId, placeAfter) {
  const fromIndex = playerPool.findIndex(player => player.id === draggedId);
  const toIndexRaw = playerPool.findIndex(player => player.id === targetId);
  if (fromIndex < 0 || toIndexRaw < 0 || fromIndex === toIndexRaw) {
    return;
  }

  const [moved] = playerPool.splice(fromIndex, 1);
  let toIndex = toIndexRaw;
  if (fromIndex < toIndexRaw) {
    toIndex -= 1;
  }
  if (placeAfter) {
    toIndex += 1;
  }

  if (toIndex < 0) {
    toIndex = 0;
  }
  if (toIndex > playerPool.length) {
    toIndex = playerPool.length;
  }

  playerPool.splice(toIndex, 0, moved);
  savePlayerPool();
  renderPlayerPool();
  setPlayerPoolMessage('Player order updated.');
}

function getDropInfo(clientX, clientY, draggedId) {
  const targetElement = document.elementFromPoint(clientX, clientY);
  if (!targetElement) {
    return null;
  }

  const targetRow = targetElement.closest('.player-row');
  if (!targetRow) {
    return null;
  }

  const targetId = targetRow.dataset.playerId;
  if (!targetId || targetId === draggedId) {
    return null;
  }

  const rect = targetRow.getBoundingClientRect();
  const placeAfter = clientY > rect.top + rect.height / 2;
  return {
    targetId,
    placeAfter,
  };
}

function onDragPointerMove(event) {
  if (!dragState.active || event.pointerId !== dragState.pointerId) {
    return;
  }

  const draggedRow = playerPoolList.querySelector(`[data-player-id="${dragState.draggedPlayerId}"]`);
  if (draggedRow) {
    draggedRow.classList.add('dragging-row');
  }

  clearDragMarkers();
  if (draggedRow) {
    draggedRow.classList.add('dragging-row');
  }

  const dropInfo = getDropInfo(event.clientX, event.clientY, dragState.draggedPlayerId);
  if (!dropInfo) {
    return;
  }

  const targetRow = playerPoolList.querySelector(`[data-player-id="${dropInfo.targetId}"]`);
  if (!targetRow) {
    return;
  }

  targetRow.classList.add(dropInfo.placeAfter ? 'drop-after' : 'drop-before');
  event.preventDefault();
}

function finishPointerDrag(event) {
  if (!dragState.active || event.pointerId !== dragState.pointerId) {
    return;
  }

  const dropInfo = getDropInfo(event.clientX, event.clientY, dragState.draggedPlayerId);
  const draggedId = dragState.draggedPlayerId;

  clearDragMarkers();
  dragState = {
    active: false,
    pointerId: null,
    draggedPlayerId: null,
  };

  if (dropInfo && draggedId) {
    movePlayerInPool(draggedId, dropInfo.targetId, dropInfo.placeAfter);
  }
}

function onDragPointerCancel(event) {
  if (!dragState.active || event.pointerId !== dragState.pointerId) {
    return;
  }
  clearDragMarkers();
  dragState = {
    active: false,
    pointerId: null,
    draggedPlayerId: null,
  };
}

function addPlayerToPool() {
  const name = playerNameInput.value.trim();
  if (!name) {
    setPlayerPoolMessage('Enter a player name before adding.', true);
    return;
  }

  const initials = deriveInitials(name);
  if (!initials) {
    setPlayerPoolMessage('Player name must produce 2 or 3 initials.', true);
    return;
  }

  const duplicate = playerPool.some(player => player.name.toLowerCase() === name.toLowerCase());
  if (duplicate) {
    setPlayerPoolMessage('That player is already in the list.', true);
    return;
  }

  playerPool.push({
    id: makePlayerId(),
    name,
    initials,
  });

  savePlayerPool();
  renderPlayerPool();
  setPlayerPoolMessage(`Added ${name} (${initials}).`);
  playerNameInput.value = '';
  playerNameInput.focus();
}

function removePlayerFromPool(playerId) {
  captureSelectionsFromDom();
  playerPool = playerPool.filter(player => player.id !== playerId);
  delete playerSelections[playerId];
  savePlayerPool();
  renderPlayerPool();
}

function clearPlayerPool() {
  playerPool = [];
  playerSelections = {};
  savePlayerPool();
  renderPlayerPool();
  team1NameInput.value = '';
  team2NameInput.value = '';
  updateStarterLabels();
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

function getRotationConfigForGame(gameIndex) {
  if (gameIndex === 0) {
    return gameOneRotation;
  }

  const secondGameChoice = tournament?.secondGameOrderChoice || 'A';
  if (gameIndex === 1) {
    return secondGameChoice === 'B' ? gameTwoOptionB : gameTwoOptionA;
  }

  return secondGameChoice === 'B' ? gameTwoOptionA : gameTwoOptionB;
}

function getTeamNamesForConfig(config) {
  return {
    team1Name: config.team1.map(i => tournament.players[i].initials).join('-'),
    team2Name: config.team2.map(i => tournament.players[i].initials).join('-'),
  };
}

function formatSecondGameOrderDescription() {
  const config = getRotationConfigForGame(1);
  const names = getTeamNamesForConfig(config);
  const selectedLabel = tournament.secondGameOrderChoice === 'B' ? 'Option B' : 'Option A';
  return `${selectedLabel}: ${names.team1Name} vs ${names.team2Name}`;
}

function updateSecondGameOrderUi() {
  if (!tournament || tournament.currentGameIndex !== 0) {
    hideElement(secondGameOrderBox);
    return;
  }

  secondGameOrderSummary.textContent = `Game 2 order selected: ${formatSecondGameOrderDescription()}`;
  showElement(secondGameOrderBox);
}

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
  const config = getRotationConfigForGame(gameIndex);
  return getTeamNamesForConfig(config);
}

function applyTeamRotation(gameIndex) {
  const config = getRotationConfigForGame(gameIndex);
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
  correctionModeActive = false;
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
  hideElement(toggleCorrectionModeButton);
  hideElement(secondGameOrderBox);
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

function recomputeGamePoints() {
  let team1Total = 0;
  let team2Total = 0;

  currentGame.rounds.forEach(round => {
    if (round.winningTeam === 1) {
      team1Total += round.points;
    } else {
      team2Total += round.points;
    }
  });

  currentGame.team1Points = team1Total;
  currentGame.team2Points = team2Total;
}

function resetRoundFormMode() {
  editingRoundIndex = null;
  roundSubmitButton.textContent = 'Submit Round';
  hideElement(cancelRoundEditButton);
}

function setCorrectionMode(active) {
  correctionModeActive = !!active;

  if (!currentGame || !currentGame.winner) {
    correctionModeActive = false;
  }

  if (correctionModeActive) {
    toggleCorrectionModeButton.textContent = 'Exit Correction Mode';
    roundSubmitButton.disabled = false;
    roundPointsInput.disabled = false;
    cancelRoundEditButton.disabled = false;
    roundMessage.textContent = 'Correction mode enabled. Click Edit on a round to update it.';
  } else {
    toggleCorrectionModeButton.textContent = 'Enable Correction Mode';
    resetRoundFormMode();
    if (currentGame && currentGame.winner) {
      roundSubmitButton.disabled = true;
      roundPointsInput.disabled = true;
      cancelRoundEditButton.disabled = true;
    }
  }

  renderScoreTally();
}

function enterRoundEditMode(roundIndex) {
  if (currentGame.winner && !correctionModeActive) {
    roundMessage.textContent = 'Round edits are disabled after the game is settled.';
    return;
  }

  const round = currentGame.rounds[roundIndex];
  if (!round) {
    return;
  }

  editingRoundIndex = roundIndex;
  const winnerRadio = roundForm.querySelector(`input[name="winningTeam"][value="${round.winningTeam}"]`);
  if (winnerRadio) {
    winnerRadio.checked = true;
  }
  roundPointsInput.value = round.points;
  roundSubmitButton.textContent = `Save Round ${roundIndex + 1}`;
  showElement(cancelRoundEditButton);
  roundMessage.textContent = `Editing Round ${roundIndex + 1}. Update values and save.`;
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
      <div class="tally-actions">
        <button type="button" class="ghost-button edit-round-button" data-round-index="${index}" ${(currentGame.winner && !correctionModeActive) ? 'disabled' : ''}>Edit</button>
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

function rollbackSettlement() {
  if (!currentGame || !currentGame.settlementSnapshot) {
    return;
  }

  const snapshot = currentGame.settlementSnapshot;
  tournament.players.forEach((player, index) => {
    player.totalPoints -= snapshot.playerPointDeltas[index] || 0;
    player.totalPayout -= snapshot.playerPayoutDeltas[index] || 0;
  });

  currentGame.settlementSnapshot = null;
}

function settleGame(winningTeam) {
  rollbackSettlement();
  currentGame.winner = winningTeam;
  resetRoundFormMode();
  const payoutPerPlayer = computePayoutTier(winningTeam);

  const playerPointDeltas = [0, 0, 0, 0];
  const playerPayoutDeltas = [0, 0, 0, 0];

  const winningPlayers = tournament.players.filter(player => player.team === winningTeam);
  winningPlayers.forEach(player => {
    const index = tournament.players.indexOf(player);
    player.totalPayout += payoutPerPlayer;
    playerPayoutDeltas[index] += payoutPerPlayer;
  });
  winningPlayers.forEach(player => {
    const index = tournament.players.indexOf(player);
    const teamPoints = winningTeam === 1 ? currentGame.team1Points : currentGame.team2Points;
    player.totalPoints += teamPoints;
    playerPointDeltas[index] += teamPoints;
  });

  const losingTeam = winningTeam === 1 ? 2 : 1;
  const losingPlayers = tournament.players.filter(player => player.team === losingTeam);
  losingPlayers.forEach(player => {
    const index = tournament.players.indexOf(player);
    player.totalPayout -= payoutPerPlayer;
    playerPayoutDeltas[index] -= payoutPerPlayer;
  });
  losingPlayers.forEach(player => {
    const index = tournament.players.indexOf(player);
    const losingPoints = winningTeam === 1 ? currentGame.team2Points : currentGame.team1Points;
    player.totalPoints += losingPoints;
    playerPointDeltas[index] += losingPoints;
  });

  currentGame.settlementSnapshot = {
    winnerTeam: winningTeam,
    payoutPerPlayer,
    playerPointDeltas,
    playerPayoutDeltas,
  };

  renderScoreTally();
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
  showElement(toggleCorrectionModeButton);
  setCorrectionMode(false);
  if (tournament.currentGameIndex < 2) {
    showElement(nextGameButton);
    hideElement(viewRankingButton);
    updateSecondGameOrderUi();
  } else {
    showElement(viewRankingButton);
    hideElement(nextGameButton);
    hideElement(secondGameOrderBox);
  }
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
    secondGameOrderChoice: 'A',
    overallBonusApplied: false,
  };
  currentGame = {
    team1Name,
    team2Name,
    team1Points: 0,
    team2Points: 0,
    rounds: [],
    winner: null,
    settlementSnapshot: null,
    startingPlayerIndex,
    nextStarterIndex: (startingPlayerIndex + 1) % 4,
  };
  showElement(gameSection);
  hideElement(setupSection);
  hideElement(rankingSection);
  roundPointsInput.disabled = false;
  roundSubmitButton.disabled = false;
  cancelRoundEditButton.disabled = false;
  resetRoundFormMode();
  setCorrectionMode(false);
  applyTeamRotation(tournament.currentGameIndex);
  hideElement(secondGameOrderBox);
  updateGameLabels();
  renderTeamPlayers();
  renderScoreTally();
  persistState('game');
}

setupForm.addEventListener('submit', event => {
  event.preventDefault();
  setupError.textContent = '';

  autoBuildTeamsFromSelections(false);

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
  if (currentGame.winner && editingRoundIndex === null) {
    roundMessage.textContent = 'Select Edit on a round while in correction mode to change a settled game.';
    return;
  }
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

  if (editingRoundIndex !== null) {
    const wasCorrectionMode = correctionModeActive;
    const roundToEdit = currentGame.rounds[editingRoundIndex];
    if (!roundToEdit) {
      roundMessage.textContent = 'Round no longer exists. Try again.';
      resetRoundFormMode();
      return;
    }
    roundToEdit.winningTeam = winningTeam;
    roundToEdit.points = points;
    recomputeGamePoints();
    const editedRound = editingRoundIndex + 1;
    roundMessage.textContent = `Round ${editedRound} updated.`;
    resetRoundFormMode();

    if (currentGame.team1Points >= 100 || currentGame.team2Points >= 100) {
      const winnerTeam = currentGame.team1Points >= 100 ? 1 : 2;
      settleGame(winnerTeam);
      if (wasCorrectionMode) {
        setCorrectionMode(true);
      }
    } else {
      rollbackSettlement();
      currentGame.winner = null;
      hideElement(resultCard);
      setCorrectionMode(false);
      roundSubmitButton.disabled = false;
      roundPointsInput.disabled = false;
      cancelRoundEditButton.disabled = false;
      roundMessage.textContent = `Round ${editedRound} updated. Game winner removed until a team reaches 100 again.`;
    }
  } else {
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
    currentGame.startingPlayerIndex = currentGame.nextStarterIndex;
    updateNextStarter();
  }

  roundPointsInput.value = '';
  renderScoreTally();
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
    settlementSnapshot: null,
    startingPlayerIndex: currentGame.nextStarterIndex,
    nextStarterIndex: (currentGame.nextStarterIndex + 1) % 4,
  };
  applyTeamRotation(tournament.currentGameIndex);
  updateGameLabels();
  renderTeamPlayers();
  renderScoreTally();
  hideElement(resultCard);
  hideElement(secondGameOrderBox);
  hideElement(toggleCorrectionModeButton);
  setCorrectionMode(false);
  roundSubmitButton.disabled = false;
  cancelRoundEditButton.disabled = false;
  resetRoundFormMode();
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

toggleSecondGameOrderButton.addEventListener('click', () => {
  if (!tournament || tournament.currentGameIndex !== 0) {
    return;
  }
  tournament.secondGameOrderChoice = tournament.secondGameOrderChoice === 'B' ? 'A' : 'B';
  updateSecondGameOrderUi();
  persistState('game');
});

addPlayerButton.addEventListener('click', addPlayerToPool);
clearPlayersButton.addEventListener('click', clearPlayerPool);

playerNameInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    addPlayerToPool();
  }
});

playerPoolList.addEventListener('change', event => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }

  const row = target.closest('.player-row');
  if (!row) {
    return;
  }

  const selectInput = row.querySelector('.player-select');
  const teamOneInput = row.querySelector('.team-one-select');

  if (target.classList.contains('player-select')) {
    if (!selectInput.checked) {
      teamOneInput.checked = false;
    }
    teamOneInput.disabled = !selectInput.checked;
  }

  captureSelectionsFromDom();
  autoBuildTeamsFromSelections();
});

playerPoolList.addEventListener('pointerdown', event => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  const handle = target.closest('.drag-handle');
  if (!handle) {
    return;
  }

  const row = handle.closest('.player-row');
  if (!row) {
    return;
  }

  captureSelectionsFromDom();
  dragState = {
    active: true,
    pointerId: event.pointerId,
    draggedPlayerId: row.dataset.playerId,
  };
  row.classList.add('dragging-row');
  handle.setPointerCapture(event.pointerId);
  event.preventDefault();
});

playerPoolList.addEventListener('pointermove', onDragPointerMove);
playerPoolList.addEventListener('pointerup', finishPointerDrag);
playerPoolList.addEventListener('pointercancel', onDragPointerCancel);

playerPoolList.addEventListener('click', event => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }
  const removeButton = target.closest('[data-remove-player]');
  if (!removeButton) {
    return;
  }
  const playerId = removeButton.getAttribute('data-remove-player');
  if (!playerId) {
    return;
  }
  removePlayerFromPool(playerId);
});

scoreTally.addEventListener('click', event => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  const editButton = target.closest('.edit-round-button');
  if (!editButton) {
    return;
  }

  const indexValue = Number(editButton.getAttribute('data-round-index'));
  if (Number.isNaN(indexValue)) {
    return;
  }

  enterRoundEditMode(indexValue);
});

cancelRoundEditButton.addEventListener('click', () => {
  resetRoundFormMode();
  roundPointsInput.value = '';
  roundMessage.textContent = 'Round edit canceled.';
});

toggleCorrectionModeButton.addEventListener('click', () => {
  if (!currentGame || !currentGame.winner) {
    return;
  }
  setCorrectionMode(!correctionModeActive);
});

team1NameInput.addEventListener('input', updateStarterLabels);
team2NameInput.addEventListener('input', updateStarterLabels);

const starterRadios = document.querySelectorAll('input[name="startingPlayer"]');
starterRadios.forEach(radio => {
  radio.addEventListener('change', updateStarterLabels);
});

updateStarterLabels();
playerPool = loadPlayerPool();
renderPlayerPool();
captureSelectionsFromDom();
hideElement(toggleCorrectionModeButton);
if (!restoreSavedTournament()) {
  updateSaveBanner();
}
