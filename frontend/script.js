
// ========================================
// WORDSPARK - COMPLETE GAME CODE
// Result Card + Confetti + Four Game Modes
// ========================================

// HTML ELEMENTS
const homeScreen = document.getElementById("home-screen");
const gameScreen = document.getElementById("game-screen");
const modeTitle = document.getElementById("mode-title");
const gameBoard = document.getElementById("game-board");
const gameMessage = document.getElementById("game-message");
const keyboard = document.getElementById("keyboard");
const submitButton = document.getElementById("submit-button");
const newGameButton = document.getElementById("new-game-button");
const backButton = document.getElementById("back-button");
const timerContainer = document.getElementById("timer-container");
const timerDisplay = document.getElementById("timer");
const gamesPlayedDisplay = document.getElementById("games-played");
const streakDisplay = document.getElementById("current-streak");
const pointsDisplay = document.getElementById("total-points");

// ========================================
// WORD LIST
// ========================================

let words = [];
let wordsLoaded = false;
let usingBackupWords = false;

const backupWords = [
    "APPLE", "MANGO", "GRAPE", "TIGER", "HOUSE",
    "BREAD", "PLANT", "CHAIR", "WATER", "SMILE",
    "TRAIN", "SWEET", "CLOUD", "DREAM", "EARTH",
    "LIGHT", "TABLE", "MUSIC", "GREEN", "BLACK",
    "STONE", "FRUIT", "BEACH", "HEART", "PLANE",
    "RIVER", "NIGHT", "HAPPY", "MONEY", "WORLD"
];

// ========================================
// GAME VARIABLES
// ========================================

let secretWord = "";
let currentGuess = "";
let attempts = 0;
let gameOver = false;
let currentMode = "daily";
let timerInterval = null;
let timeLeft = 60;

let hardRequiredPositions = {};
let hardRequiredLetters = new Set();
let hardForbiddenPositions = {};

let gamesPlayed = Number(localStorage.getItem("wsGames")) || 0;
let currentStreak = Number(localStorage.getItem("wsStreak")) || 0;
let totalPoints = Number(localStorage.getItem("wsPoints")) || 0;

updateStats();

// ========================================
// RESULT CARD
// ========================================

function createResultCard() {
    let card = document.getElementById("result-card");

    if (!card) {
        card = document.createElement("div");
        card.id = "result-card";
        card.className = "result-card";
        card.style.display = "none";

        gameBoard.insertAdjacentElement("afterend", card);
    }

    return card;
}

function showResultCard(won, pointsEarned = 0) {
    const card = createResultCard();

    card.className = won
        ? "result-card result-win"
        : "result-card result-loss";

    card.style.display = "block";

    const heading = document.createElement("h2");
    heading.textContent = won ? "🏆 YOU WON!" : "😢 GAME OVER!";

    const word = document.createElement("p");
    word.className = "result-word";
    word.textContent = "Secret word: " + secretWord;

    const attemptInfo = document.createElement("p");
    attemptInfo.textContent =
        "Attempts used: " + attempts + " / 6";

    const points = document.createElement("p");
    points.className = "result-points";
    points.textContent = "⭐ Points earned: " + pointsEarned;

    const message = document.createElement("p");
    message.textContent = won
        ? "Amazing work! You guessed the word!"
        : "Better luck next time! Keep playing!";

    card.replaceChildren(
        heading,
        word,
        attemptInfo,
        points,
        message
    );
}

function hideResultCard() {
    const card = document.getElementById("result-card");

    if (card) {
        card.style.display = "none";
    }
}

// ========================================
// LOAD WORDS FROM WORDS.TXT
// ========================================

async function loadWords() {
    if (wordsLoaded) return;

    try {
        const fileURL = new URL("words.txt", document.baseURI);
        const response = await fetch(fileURL);

        if (!response.ok) {
            throw new Error("HTTP error: " + response.status);
        }

        const fileText = await response.text();

        const loadedWords = fileText
            .split(/\r?\n/)
            .map(word => word.trim().toUpperCase())
            .filter(word => /^[A-Z]{5}$/.test(word));

        if (loadedWords.length === 0) {
            throw new Error("No valid five-letter words found.");
        }

        words = [...new Set(loadedWords)];
        wordsLoaded = true;
        usingBackupWords = false;

        console.log("Words loaded:", words);

    } catch (error) {
        console.error("Unable to load words.txt:", error);

        words = backupWords;
        wordsLoaded = true;
        usingBackupWords = true;

        console.warn("Using backup words.");
    }
}

// ========================================
// DAILY WORD
// ========================================

function getDailyWord() {
    const startDate = new Date(2026, 0, 1);
    const today = new Date();

    const days = Math.floor(
        (
            new Date(
                today.getFullYear(),
                today.getMonth(),
                today.getDate()
            ) - startDate
        ) / 86400000
    );

    const index = ((days % words.length) + words.length) % words.length;

    return words[index];
}

// ========================================
// RANDOM WORD
// ========================================

function getRandomWord() {
    return words[Math.floor(Math.random() * words.length)];
}

// ========================================
// MODE BUTTONS
// ========================================

document.querySelectorAll(".mode-card[data-mode]").forEach(button => {
    button.addEventListener("click", function() {
        startGame(button.dataset.mode);
    });
});

// ========================================
// START GAME
// ========================================

async function startGame(mode) {
    stopTimer();
    await loadWords();

    currentMode = mode;

    if (mode === "daily") {
        secretWord = getDailyWord();
        modeTitle.textContent = "🌞 Daily Challenge";
    } else if (mode === "classic") {
        secretWord = getRandomWord();
        modeTitle.textContent = "🎲 Classic Mode";
    } else if (mode === "timed") {
        secretWord = getRandomWord();
        modeTitle.textContent = "⏱️ Timed Mode";
    } else {
        secretWord = getRandomWord();
        modeTitle.textContent = "🔥 Hard Mode";
    }

    homeScreen.style.display = "none";
    gameScreen.style.display = "block";

    currentGuess = "";
    attempts = 0;
    gameOver = false;

    hardRequiredPositions = {};
    hardRequiredLetters = new Set();
    hardForbiddenPositions = {};

    hideResultCard();

    gameMessage.textContent = usingBackupWords
        ? "Backup word list loaded. Check words.txt when possible."
        : "💡 Enter your 5-letter guess.";

    submitButton.disabled = false;
    submitButton.style.display = "block";
    newGameButton.style.display = "none";

    timerContainer.style.display =
        mode === "timed" ? "block" : "none";

    createBoard();
    createKeyboard();

    if (mode === "timed") {
        startTimer();
    }
}

// ========================================
// CREATE BOARD
// ========================================

function createBoard() {
    gameBoard.innerHTML = "";

    for (let r = 0; r < 6; r++) {
        const row = document.createElement("div");
        row.className = "guess-row";

        for (let c = 0; c < 5; c++) {
            const tile = document.createElement("div");
            tile.className = "guess-tile";
            row.appendChild(tile);
        }

        gameBoard.appendChild(row);
    }
}

// ========================================
// CREATE KEYBOARD
// ========================================

function createKeyboard() {
    keyboard.innerHTML = "";

    const rows = [
        "QWERTYUIOP",
        "ASDFGHJKL",
        "ZXCVBNM"
    ];

    rows.forEach(row => {
        const rowElement = document.createElement("div");
        rowElement.className = "keyboard-row";

        for (const letter of row) {
            const key = document.createElement("button");

            key.textContent = letter;
            key.className = "key-button";
            key.dataset.letter = letter;

            key.addEventListener("click", function() {
                addLetter(letter);
            });

            rowElement.appendChild(key);
        }

        keyboard.appendChild(rowElement);
    });

    const actionRow = document.createElement("div");
    actionRow.className = "keyboard-row";

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "⌫";
    deleteButton.className = "key-button";
    deleteButton.addEventListener("click", deleteLetter);

    actionRow.appendChild(deleteButton);
    keyboard.appendChild(actionRow);
}

// ========================================
// ADD LETTER
// ========================================

function addLetter(letter) {
    if (gameOver || currentGuess.length >= 5) return;

    currentGuess += letter;
    updateBoard();
}

// ========================================
// DELETE LETTER
// ========================================

function deleteLetter() {
    if (gameOver) return;

    currentGuess = currentGuess.slice(0, -1);
    updateBoard();
}

// ========================================
// UPDATE BOARD
// ========================================

function updateBoard() {
    const row = gameBoard.children[attempts];

    if (!row) return;

    for (let i = 0; i < 5; i++) {
        row.children[i].textContent = currentGuess[i] || "";
    }
}

// ========================================
// HARD MODE VALIDATION
// ========================================

function validateHardGuess(guess) {
    for (const position in hardRequiredPositions) {
        const index = Number(position);
        const requiredLetter = hardRequiredPositions[position];

        if (guess[index] !== requiredLetter) {
            return "Keep " + requiredLetter +
                " in position " + (index + 1) + "!";
        }
    }

    for (const letter of hardRequiredLetters) {
        if (!guess.includes(letter)) {
            return "Your guess must include " + letter + "!";
        }
    }

    for (const letter in hardForbiddenPositions) {
        const positions = hardForbiddenPositions[letter];

        for (const position of positions) {
            if (guess[position] === letter) {
                return "Move " + letter +
                    " to a different position!";
            }
        }
    }

    return null;
}

// ========================================
// CHECK LETTER FEEDBACK
// ========================================

function getFeedback(guess) {
    const result = Array(5).fill("absent");
    const remaining = {};

    for (let i = 0; i < 5; i++) {
        if (guess[i] === secretWord[i]) {
            result[i] = "correct";
        } else {
            const letter = secretWord[i];
            remaining[letter] = (remaining[letter] || 0) + 1;
        }
    }

    for (let i = 0; i < 5; i++) {
        if (result[i] === "correct") continue;

        const letter = guess[i];

        if (remaining[letter] > 0) {
            result[i] = "present";
            remaining[letter]--;
        }
    }

    return result;
}

// ========================================
// UPDATE KEYBOARD COLOURS
// ========================================

function updateKeyboardColours(guess, feedback) {
    for (let i = 0; i < 5; i++) {
        const letter = guess[i];

        const key = keyboard.querySelector(
            '[data-letter="' + letter + '"]'
        );

        if (!key) continue;

        if (feedback[i] === "correct") {
            key.classList.remove("present", "absent");
            key.classList.add("correct");

        } else if (
            feedback[i] === "present" &&
            !key.classList.contains("correct")
        ) {
            key.classList.remove("absent");
            key.classList.add("present");

        } else if (
            feedback[i] === "absent" &&
            !key.classList.contains("correct") &&
            !key.classList.contains("present")
        ) {
            key.classList.add("absent");
        }
    }
}

// ========================================
// SAVE HARD MODE HINTS
// ========================================

function saveHardModeHints(guess, feedback) {
    for (let i = 0; i < 5; i++) {
        const letter = guess[i];

        if (feedback[i] === "correct") {
            hardRequiredPositions[i] = letter;
            hardRequiredLetters.add(letter);

        } else if (feedback[i] === "present") {
            hardRequiredLetters.add(letter);

            if (!hardForbiddenPositions[letter]) {
                hardForbiddenPositions[letter] = new Set();
            }

            hardForbiddenPositions[letter].add(i);
        }
    }
}

// ========================================
// SUBMIT GUESS
// ========================================

submitButton.addEventListener("click", checkGuess);

function checkGuess() {
    if (gameOver) return;

    if (currentGuess.length !== 5) {
        gameMessage.textContent = "Enter exactly 5 letters.";
        return;
    }

    if (currentMode === "hard") {
        const errorMessage = validateHardGuess(currentGuess);

        if (errorMessage) {
            gameMessage.textContent = errorMessage;
            return;
        }
    }

    const guess = currentGuess;
    const feedback = getFeedback(guess);
    const row = gameBoard.children[attempts];

    for (let i = 0; i < 5; i++) {
        row.children[i].classList.add(feedback[i]);
    }

    updateKeyboardColours(guess, feedback);

    if (currentMode === "hard") {
        saveHardModeHints(guess, feedback);
    }

    // Count the submitted guess
    attempts++;

    // PLAYER WINS
    if (guess === secretWord) {
        gameMessage.textContent =
            "🎉 AMAZING! YOU GUESSED THE WORD! 🏆";

        currentStreak++;

        const pointsEarned = Math.max(10, 70 - attempts * 10);
        totalPoints += pointsEarned;

        finishGame(true, pointsEarned);
        return;
    }

    // PLAYER LOSES
    if (attempts === 6) {
        gameMessage.textContent =
            "Game over! The word was " + secretWord;

        currentStreak = 0;

        finishGame(false, 0);
        return;
    }

    currentGuess = "";

    gameMessage.textContent =
        currentMode === "hard"
            ? "Try again! Remember your hints."
            : "Not quite! Try again.";
}

// ========================================
// CONFETTI CELEBRATION
// ========================================

function launchCelebration() {
    const oldConfetti = document.getElementById("confetti-container");

    if (oldConfetti) {
        oldConfetti.remove();
    }

    const confettiContainer = document.createElement("div");
    confettiContainer.id = "confetti-container";

    confettiContainer.style.position = "fixed";
    confettiContainer.style.inset = "0";
    confettiContainer.style.width = "100%";
    confettiContainer.style.height = "100%";
    confettiContainer.style.pointerEvents = "none";
    confettiContainer.style.overflow = "hidden";
    confettiContainer.style.zIndex = "9999";

    document.body.appendChild(confettiContainer);

    const emojis = [
        "🎉", "🎊", "✨", "🌟", "💜",
        "🏆", "🎈", "⭐", "🥳", "💫"
    ];

    for (let i = 0; i < 55; i++) {
        const piece = document.createElement("span");

        piece.textContent =
            emojis[Math.floor(Math.random() * emojis.length)];

        piece.style.position = "absolute";
        piece.style.left = Math.random() * 100 + "%";
        piece.style.top = "-50px";
        piece.style.fontSize = (18 + Math.random() * 20) + "px";

        const duration = 2 + Math.random() * 3;
        const drift = (Math.random() - 0.5) * 250;

        piece.animate(
            [
                {
                    transform: "translate(0, 0) rotate(0deg)",
                    opacity: 1
                },
                {
                    transform:
                        "translate(" + drift + "px, 110vh) rotate(720deg)",
                    opacity: 0
                }
            ],
            {
                duration: duration * 1000,
                easing: "ease-in",
                fill: "forwards"
            }
        );

        confettiContainer.appendChild(piece);
    }

    setTimeout(function() {
        confettiContainer.remove();
    }, 5500);
}

// ========================================
// TIMER
// ========================================

function startTimer() {
    timeLeft = 60;
    timerDisplay.textContent = timeLeft;

    timerInterval = setInterval(function() {
        if (gameOver) {
            stopTimer();
            return;
        }

        timeLeft--;
        timerDisplay.textContent = timeLeft;

        if (timeLeft <= 0) {
            stopTimer();

            gameMessage.textContent =
                "⏰ Time is up! The word was " + secretWord;

            currentStreak = 0;

            finishGame(false, 0);
        }
    }, 1000);
}

function stopTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

// ========================================
// FINISH GAME
// ========================================

function finishGame(won, pointsEarned = 0) {
    gameOver = true;
    stopTimer();

    gamesPlayed++;

    if (won) {
        launchCelebration();
    }

    localStorage.setItem("wsGames", gamesPlayed);
    localStorage.setItem("wsStreak", currentStreak);
    localStorage.setItem("wsPoints", totalPoints);

    updateStats();

    submitButton.disabled = true;
    newGameButton.style.display = "block";

    // SHOW THE NEW RESULT CARD
    showResultCard(won, pointsEarned);
}

// ========================================
// UPDATE STATISTICS
// ========================================

function updateStats() {
    gamesPlayedDisplay.textContent = gamesPlayed;
    streakDisplay.textContent = currentStreak;
    pointsDisplay.textContent = totalPoints;
}

// ========================================
// PLAY AGAIN
// ========================================

newGameButton.addEventListener("click", function() {
    startGame(currentMode);
});

// ========================================
// BACK TO HOME
// ========================================

backButton.addEventListener("click", function() {
    stopTimer();

    gameScreen.style.display = "none";
    homeScreen.style.display = "block";

    hideResultCard();
});

// ========================================
// PHYSICAL KEYBOARD
// ========================================

document.addEventListener("keydown", function(event) {
    if (gameScreen.style.display === "none" || gameOver) {
        return;
    }

    const key = event.key.toUpperCase();

    if (/^[A-Z]$/.test(key)) {
        addLetter(key);
    } else if (event.key === "Backspace") {
        deleteLetter();
    } else if (event.key === "Enter") {
        checkGuess();
    }
});
