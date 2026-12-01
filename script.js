
const players = [];
let currentPhase = "انتظار";
let day = 1;
let gameStarted = false;

const playerName = document.getElementById("playerName");
const joinBtn = document.getElementById("joinBtn");
const playersList = document.getElementById("players");
const phaseText = document.getElementById("phase");
const nightBtn = document.getElementById("nightBtn");
const dayBtn = document.getElementById("dayBtn");

function renderPlayers() {
    playersList.innerHTML = "";

    players.forEach((player, index) => {
        const item = document.createElement("li");
        item.textContent = `${index + 1}. ${player}`;
        playersList.appendChild(item);
    });
}

function addPlayer() {
    const name = playerName.value.trim();

    if (!name) {
        alert("نام بازیکن را وارد کن");
        return;
    }

    if (gameStarted) {
        alert("بازی شروع شده است");
        return;
    }

    if (players.includes(name)) {
        alert("این بازیکن قبلاً وارد شده است");
        return;
    }

    players.push(name);
    playerName.value = "";

    renderPlayers();
}

function startNight() {
    if (players.length < 4) {
        alert("حداقل ۴ بازیکن لازم است");
        return;
    }

    gameStarted = true;
    currentPhase = "شب";
    phaseText.textContent = `شب ${day}`;
}

function startDay() {
    if (!gameStarted) {
        alert("ابتدا بازی را شروع کن");
        return;
    }

    currentPhase = "روز";
    phaseText.textContent = `روز ${day}`;
    day++;
}

joinBtn.addEventListener("click", addPlayer);
nightBtn.addEventListener("click", startNight);
dayBtn.addEventListener("click", startDay);

playerName.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        addPlayer();
    }
});

renderPlayers();

