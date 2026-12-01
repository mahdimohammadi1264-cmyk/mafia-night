
const game = {
    players: [],
    roomCode: null,
    phase: "waiting",
    day: 1,
    host: false
};

const roles = [
    "رئیس مافیا",
    "مافیا",
    "ناتو",
    "گروگان‌گیر",
    "پزشک",
    "نگهبان",
    "تفنگدار",
    "کارآگاه",
    "شهروند"
];

function createRoom() {
    game.roomCode = Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase();

    game.host = true;

    showStatus("اتاق ساخته شد: " + game.roomCode);
}

function joinRoom() {
    const code = document.getElementById("roomCode")?.value;

    if (!code) {
        showStatus("کد اتاق را وارد کنید.");
        return;
    }

    game.roomCode = code.toUpperCase();
    showStatus("کد اتاق ثبت شد: " + game.roomCode);
}

function addPlayer(name) {
    if (!name || name.trim() === "") {
        showStatus("نام بازیکن را وارد کنید.");
        return;
    }

    game.players.push({
        name: name.trim(),
        role: null,
        alive: true
    });

    renderPlayers();
}

function renderPlayers() {
    const area = document.getElementById("players");
    if (!area) return;

    area.innerHTML = "";

    game.players.forEach((player, index) => {
        const card = document.createElement("div");
        card.className = "player" + (player.alive ? "" : " dead");

        card.textContent =
            (index + 1) + ". " +
            player.name +
            (player.alive ? " 🟢" : " ❌");

        area.appendChild(card);
    });
}

function assignRoles(selectedRoles = roles) {
    if (game.players.length === 0) {
        showStatus("ابتدا بازیکنان را اضافه کنید.");
        return;
    }

    const shuffled = [...selectedRoles]
        .sort(() => Math.random() - 0.5);

    game.players.forEach((player, index) => {
        player.role = shuffled[index % shuffled.length];
    });

    showStatus("نقش‌ها اختصاص داده شدند.");
}

function startGame() {
    if (game.players.length < 4) {
        showStatus("برای شروع حداقل ۴ بازیکن لازم است.");
        return;
    }

    assignRoles();
    game.phase = "night";
    game.day = 1;

    showStatus("بازی شروع شد. شب اول فرا رسیده است.");
}

function nextPhase() {
    if (game.phase === "waiting") {
        showStatus("ابتدا بازی را شروع کنید.");
        return;
    }

    if (game.phase === "night") {
        game.phase = "day";
        showStatus("روز " + game.day + " آغاز شد.");
    } else {
        game.phase = "night";
        game.day++;
        showStatus("شب " + game.day + " آغاز شد.");
    }
}

function eliminatePlayer(index) {
    const player = game.players[index];

    if (!player || !player.alive) return;

    player.alive = false;

    renderPlayers();
    checkWinner();
}

function checkWinner() {
    const alive = game.players.filter(p => p.alive);

    const mafia = alive.filter(p =>
        ["رئیس مافیا", "مافیا", "ناتو", "گروگان‌گیر"]
        .includes(p.role)
    );

    const citizens = alive.length - mafia.length;

    if (mafia.length > citizens) {
        game.phase = "finished";
        showStatus("🏆 مافیا برنده بازی شد!");
    } else if (mafia.length === 0) {
        game.phase = "finished";
        showStatus("🏆 شهروندان برنده بازی شدند!");
    }
}

function showStatus(message) {
    const status = document.getElementById("status");

    if (status) {
        status.textContent = message;
    } else {
        alert(message);
    }
}

function natoOperation() {
    if (game.phase !== "night") {
        showStatus("عملیات فقط در شب قابل اجراست.");
        return;
    }

    showStatus("عملیات ناتویی انتخاب شد.");
}

function normalShot() {
    if (game.phase !== "night") {
        showStatus("شلیک فقط در شب قابل انتخاب است.");
        return;
    }

    showStatus("حالت شلیک عادی انتخاب شد.");
}

function resetGame() {
    game.players = [];
    game.phase = "waiting";
    game.day = 1;
    game.roomCode = null;

    renderPlayers();
    showStatus("بازی از نو آماده شد.");
        }
