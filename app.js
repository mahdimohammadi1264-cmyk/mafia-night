
const SUPABASE_URL = "https://gqpoxcoxnkeetdnsblfu.supabase.co";
const SUPABASE_KEY = "sb_publishable_rRNG5_r8yDiaTcsF-E2yNA_RyGbOp4S";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const $ = id => document.getElementById(id);

let players = [];
let roomCode = "";
let roomId = null;
let userId = null;
let channel = null;

const say = message => {
  const box = $("message");
  if (box) box.textContent = message;
};

const makeCode = () =>
  Array.from(
    { length: 6 },
    () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[
      Math.floor(Math.random() * 32)
    ]
  ).join("");

function setupInterface() {
  const oldButton = $("joinBtn");
  const lobby = $("lobby");

  if (!oldButton || !lobby) {
    throw new Error("ساختار HTML پیدا نشد.");
  }

  oldButton.id = "createRoomBtn";
  oldButton.textContent = "ساخت میز جدید";

  const codeInput = document.createElement("input");
  codeInput.id = "roomCode";
  codeInput.placeholder = "کد میز بازی";
  codeInput.maxLength = 6;
  codeInput.autocomplete = "off";

  const joinButton = document.createElement("button");
  joinButton.id = "joinRoomBtn";
  joinButton.textContent = "ورود به میز";
  joinButton.type = "button";

  lobby.appendChild(codeInput);
  lobby.appendChild(joinButton);

  const info = document.createElement("div");
  info.id = "roomInfo";
  info.textContent = "کد اتاق: هنوز ساخته نشده";
  lobby.appendChild(info);

  const count = document.createElement("p");
  count.id = "count";
  count.textContent = "تعداد بازیکنان: 0";
  lobby.appendChild(count);

  $("createRoomBtn").addEventListener("click", createRoom);
  $("joinRoomBtn").addEventListener("click", joinRoom);
}

async function initialize() {
  try {
    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    if (data.session) {
      userId = data.session.user.id;
    } else {
      const result = await db.auth.signInAnonymously();

      if (result.error) throw result.error;

      userId = result.data.user.id;
    }

    setupInterface();
    say("آماده ورود به بازی هستید.");
  } catch (error) {
    say("خطا در اتصال: " + error.message);
  }
}

async function createRoom() {
  const name = $("playerName").value.trim();

  if (!name) {
    say("ابتدا نام بازیکن را وارد کنید.");
    return;
  }

  try {
    say("در حال ساخت اتاق...");

    roomCode = makeCode();

    const { data: room, error } = await db
      .from("rooms")
      .insert({
        code: roomCode,
        host_id: userId,
        status: "waiting"
      })
      .select()
      .single();

    if (error) throw error;

    roomId = room.id;

    const { error: playerError } = await db
      .from("players")
      .insert({
        room_id: roomId,
        user_id: userId,
        nickname: name,
        is_host: true
      });

    if (playerError) throw playerError;

    $("roomInfo").textContent = "کد اتاق: " + roomCode;

    say("اتاق با موفقیت ساخته شد.");

    await loadPlayers();
    subscribePlayers();

  } catch (error) {
    say("خطا در ساخت اتاق: " + error.message);
  }
}

async function joinRoom() {
  const name = $("playerName").value.trim();
  const code = $("roomCode").value.trim().toUpperCase();

  if (!name || !code) {
    say("نام و کد اتاق را وارد کنید.");
    return;
  }

  try {
    say("در حال ورود به اتاق...");

    const { data: room, error } = await db
      .from("rooms")
      .select("*")
      .eq("code", code)
      .single();

    if (error) throw error;

    if (room.status !== "waiting") {
      say("این اتاق در حال اجرای بازی است.");
      return;
    }

    roomId = room.id;
    roomCode = room.code;

    const { error: playerError } = await db
      .from("players")
      .upsert({
        room_id: roomId,
        user_id: userId,
        nickname: name,
        is_host: false
      }, {
        onConflict: "room_id,user_id"
      });

    if (playerError) throw playerError;

    $("roomInfo").textContent = "کد اتاق: " + roomCode;

    say("با موفقیت وارد اتاق شدید.");

    await loadPlayers();
    subscribePlayers();

  } catch (error) {
    say("خطا در ورود: " + error.message);
  }
}

async function loadPlayers() {
  if (!roomId) return;

  const { data, error } = await db
    .from("players")
    .select("*")
    .eq("room_id", roomId)
    .order("joined_at", { ascending: true });

  if (error) {
    say("خطا در دریافت بازیکنان: " + error.message);
    return;
  }

  players = data || [];
  renderPlayers();
}

function renderPlayers() {
  const container = $("players");

  if (!container) return;

  const total = Math.max(players.length, 1);

  container.innerHTML = players.map((player, index) => {
    const angle = 2 * Math.PI * index / total - Math.PI / 2;

    const x = 50 + 43 * Math.cos(angle);
    const y = 50 + 43 * Math.sin(angle);

    const person = document.createElement("div");
    person.className = "person";
    person.style.left = x + "%";
    person.style.top = y + "%";

    const seat = document.createElement("div");
    seat.className = "seat";
    seat.textContent = index + 1;

    const name = document.createElement("div");
    name.className = "name";
    name.textContent = player.nickname;

    person.append(seat, name);
    container.appendChild(person);

    return person.outerHTML;
  }).join("");

  $("count").textContent =
    "تعداد بازیکنان: " + players.length;
}

function subscribePlayers() {
  if (channel) {
    db.removeChannel(channel);
  }

  channel = db
    .channel("room-" + roomId)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "players",
        filter: "room_id=eq." + roomId
      },
      () => loadPlayers()
    )
    .subscribe();
}

$("nightBtn").addEventListener("click", () => {
  $("phase").textContent = "مرحله: شب";
});

$("dayBtn").addEventListener("click", () => {
  $("phase").textContent = "مرحله: روز";
});

initialize();
