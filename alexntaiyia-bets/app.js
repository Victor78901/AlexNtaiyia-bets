// Betting Site Application Logic

// State Management
let currentMatch = null;
let selectedOutcome = null;
let betSlip = [];
let balance = 1000; // Starting balance
let betHistory = [];

// DOM Elements
const modal = document.getElementById('betModal');
const betSlipElement = document.getElementById('betSlip');
const betSlipToggle = document.getElementById('betSlipToggle');
const balanceElement = document.getElementById('balance');
const betCountElement = document.getElementById('betCount');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadFromLocalStorage();
    updateBalance();
    updateBetSlip();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Bet buttons
    document.querySelectorAll('.bet-button').forEach(button => {
        button.addEventListener('click', (e) => {
            const matchCard = e.target.closest('.match-card');
            openBetModal(matchCard);
        });
    });

    // Close modal
    document.querySelectorAll('.close-button').forEach(button => {
        button.addEventListener('click', closeModal);
    });

    // Modal backdrop click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    // Bet options
    document.querySelectorAll('.bet-option').forEach(option => {
        option.addEventListener('click', () => {
            selectBetOption(option);
        });
    });

    // Stake input
    const stakeInput = document.getElementById('stakeInput');
    if (stakeInput) {
        stakeInput.addEventListener('input', calculatePotentialWin);
    }

    // Confirm bet
    const confirmButton = document.getElementById('confirmBet');
    if (confirmButton) {
        confirmButton.addEventListener('click', confirmBet);
    }

    // Bet slip toggle
    if (betSlipToggle) {
        betSlipToggle.addEventListener('click', toggleBetSlip);
    }

    // Place all bets
    const placeBetsButton = document.getElementById('placeBets');
    if (placeBetsButton) {
        placeBetsButton.addEventListener('click', placeAllBets);
    }

    // CTA button
    const ctaButton = document.querySelector('.cta-button');
    if (ctaButton) {
        ctaButton.addEventListener('click', () => {
            document.getElementById('sports').scrollIntoView({ behavior: 'smooth' });
        });
    }
}

// Open Bet Modal
function openBetModal(matchCard) {
    currentMatch = {
        league: matchCard.querySelector('.league').textContent,
        team1: matchCard.querySelectorAll('.team-name')[0].textContent,
        team2: matchCard.querySelectorAll('.team-name')[1].textContent,
        odds1: matchCard.querySelectorAll('.odds')[0].textContent,
        odds2: matchCard.querySelectorAll('.odds')[1].textContent,
        drawOdds: (parseFloat(matchCard.querySelectorAll('.odds')[0].textContent) + 
                   parseFloat(matchCard.querySelectorAll('.odds')[1].textContent)) / 2
    };

    // Update modal content
    document.getElementById('modalLeague').textContent = currentMatch.league;
    document.getElementById('modalMatch').textContent = `${currentMatch.team1} vs ${currentMatch.team2}`;

    // Update bet options
    const betOptions = document.querySelectorAll('.bet-option');
    betOptions[0].querySelector('.bet-option-team').textContent = currentMatch.team1;
    betOptions[0].querySelector('.bet-option-odds').textContent = currentMatch.odds1;
    betOptions[1].querySelector('.bet-option-team').textContent = 'Draw';
    betOptions[1].querySelector('.bet-option-odds').textContent = currentMatch.drawOdds.toFixed(2);
    betOptions[2].querySelector('.bet-option-team').textContent = currentMatch.team2;
    betOptions[2].querySelector('.bet-option-odds').textContent = currentMatch.odds2;

    // Reset selection
    selectedOutcome = null;
    document.querySelectorAll('.bet-option').forEach(opt => opt.classList.remove('selected'));
    document.getElementById('stakeInput').value = '';
    document.getElementById('potentialWin').textContent = '';

    // Show modal
    modal.classList.add('active');
}

// Close Modal
function closeModal() {
    modal.classList.remove('active');
    currentMatch = null;
    selectedOutcome = null;
}

// Select Bet Option
function selectBetOption(option) {
    document.querySelectorAll('.bet-option').forEach(opt => opt.classList.remove('selected'));
    option.classList.add('selected');
    
    selectedOutcome = {
        team: option.querySelector('.bet-option-team').textContent,
        odds: parseFloat(option.querySelector('.bet-option-odds').textContent)
    };

    calculatePotentialWin();
}

// Calculate Potential Win
function calculatePotentialWin() {
    const stakeInput = document.getElementById('stakeInput');
    const potentialWinElement = document.getElementById('potentialWin');
    
    if (stakeInput && potentialWinElement && selectedOutcome) {
        const stake = parseFloat(stakeInput.value) || 0;
        const potentialWin = stake * selectedOutcome.odds;
        potentialWinElement.textContent = `Potential Win: $${potentialWin.toFixed(2)}`;
    }
}

// Confirm Bet
function confirmBet() {
    const stakeInput = document.getElementById('stakeInput');
    const stake = parseFloat(stakeInput.value);

    if (!selectedOutcome) {
        alert('Please select an outcome');
        return;
    }

    if (!stake || stake <= 0) {
        alert('Please enter a valid stake amount');
        return;
    }

    if (stake > balance) {
        alert('Insufficient balance');
        return;
    }

    // Add to bet slip
    const bet = {
        id: Date.now(),
        match: `${currentMatch.team1} vs ${currentMatch.team2}`,
        league: currentMatch.league,
        selection: selectedOutcome.team,
        odds: selectedOutcome.odds,
        stake: stake,
        potentialWin: stake * selectedOutcome.odds
    };

    betSlip.push(bet);
    updateBetSlip();
    saveToLocalStorage();
    closeModal();
    showSuccessMessage('Bet added to slip!');
}

// Update Bet Slip
function updateBetSlip() {
    const betSlipContent = document.getElementById('betSlipContent');
    const totalStakeElement = document.getElementById('totalStake');
    const potentialReturnElement = document.getElementById('potentialReturn');
    const placeBetsButton = document.getElementById('placeBets');

    if (!betSlipContent) return;

    // Update bet count
    if (betCountElement) {
        betCountElement.textContent = betSlip.length;
    }

    if (betSlip.length === 0) {
        betSlipContent.innerHTML = '<p style="text-align: center; color: #666; padding: 2rem;">No bets in slip</p>';
        if (placeBetsButton) placeBetsButton.disabled = true;
    } else {
        betSlipContent.innerHTML = betSlip.map(bet => `
            <div class="bet-slip-item">
                <div class="bet-slip-item-header">
                    <strong>${bet.league}</strong>
                    <button class="remove-bet" onclick="removeBet(${bet.id})">&times;</button>
                </div>
                <div>${bet.match}</div>
                <div style="margin-top: 0.5rem;">
                    <strong>${bet.selection}</strong> @ ${bet.odds.toFixed(2)}
                </div>
                <div style="margin-top: 0.5rem; color: #666;">
                    Stake: $${bet.stake.toFixed(2)}
                </div>
            </div>
        `).join('');
        if (placeBetsButton) placeBetsButton.disabled = false;
    }

    // Update totals
    const totalStake = betSlip.reduce((sum, bet) => sum + bet.stake, 0);
    const totalPotentialReturn = betSlip.reduce((sum, bet) => sum + bet.potentialWin, 0);

    if (totalStakeElement) totalStakeElement.textContent = `$${totalStake.toFixed(2)}`;
    if (potentialReturnElement) potentialReturnElement.textContent = `$${totalPotentialReturn.toFixed(2)}`;
}

// Remove Bet
function removeBet(betId) {
    betSlip = betSlip.filter(bet => bet.id !== betId);
    updateBetSlip();
    saveToLocalStorage();
}

// Toggle Bet Slip
function toggleBetSlip() {
    betSlipElement.classList.toggle('active');
}

// Place All Bets
function placeAllBets() {
    if (betSlip.length === 0) {
        alert('No bets to place');
        return;
    }

    const totalStake = betSlip.reduce((sum, bet) => sum + bet.stake, 0);

    if (totalStake > balance) {
        alert('Insufficient balance');
        return;
    }

    // Deduct stake
    balance -= totalStake;

    // Simulate bet results (random win/lose)
    betSlip.forEach(bet => {
        const won = Math.random() > 0.5; // 50% chance of winning
        const result = {
            ...bet,
            won: won,
            return: won ? bet.potentialWin : 0
        };
        betHistory.unshift(result);
        
        if (won) {
            balance += bet.potentialWin;
        }
    });

    // Clear bet slip
    betSlip = [];
    updateBetSlip();
    updateBalance();
    saveToLocalStorage();
    
    // Show result
    const wins = betHistory.filter(b => b.won).length;
    showSuccessMessage(`Bets placed! ${wins} won. Check your history.`);
    
    // Update bet history display
    updateBetHistory();
}

// Update Balance
function updateBalance() {
    if (balanceElement) {
        balanceElement.textContent = `$${balance.toFixed(2)}`;
    }
}

// Update Bet History
function updateBetHistory() {
    const betHistoryElement = document.getElementById('betHistoryList');
    if (!betHistoryElement) return;

    if (betHistory.length === 0) {
        betHistoryElement.innerHTML = '<p style="text-align: center; color: #666; padding: 1rem;">No betting history yet</p>';
    } else {
        betHistoryElement.innerHTML = betHistory.slice(0, 10).map(bet => `
            <div class="bet-history-item ${bet.won ? 'won' : 'lost'}">
                <div>
                    <strong>${bet.league}</strong><br>
                    <small>${bet.match}</small><br>
                    <small>${bet.selection} @ ${bet.odds.toFixed(2)}</small>
                </div>
                <div style="text-align: right;">
                    <div>$${bet.stake.toFixed(2)}</div>
                    <div class="bet-status ${bet.won ? 'won' : 'lost'}">
                        ${bet.won ? '+$' + bet.return.toFixed(2) : '-$' + bet.stake.toFixed(2)}
                    </div>
                </div>
            </div>
        `).join('');
    }
}

// Show Success Message
function showSuccessMessage(message) {
    const existingMessage = document.querySelector('.success-message');
    if (existingMessage) {
        existingMessage.remove();
    }

    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.textContent = message;
    document.body.appendChild(successDiv);

    setTimeout(() => {
        successDiv.remove();
    }, 3000);
}

// Local Storage
function saveToLocalStorage() {
    localStorage.setItem('betSlip', JSON.stringify(betSlip));
    localStorage.setItem('balance', balance.toString());
    localStorage.setItem('betHistory', JSON.stringify(betHistory));
}

function loadFromLocalStorage() {
    const savedBetSlip = localStorage.getItem('betSlip');
    const savedBalance = localStorage.getItem('balance');
    const savedBetHistory = localStorage.getItem('betHistory');

    if (savedBetSlip) betSlip = JSON.parse(savedBetSlip);
    if (savedBalance) balance = parseFloat(savedBalance);
    if (savedBetHistory) betHistory = JSON.parse(savedBetHistory);
}

// Navigation
document.querySelectorAll('nav a').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href');
        const targetSection = document.querySelector(targetId);
        if (targetSection) {
            targetSection.scrollIntoView({ behavior: 'smooth' });
        }
    });
});