
const SUPABASE_URL = "https://gqpoxcoxnkeetdnsblfu.supabase.co";
const SUPABASE_KEY = "sb_publishable_rRNG5_r8yDiaTcsF-E2yNA_RyGbOp4S";

const OWNER_ID = "9dd8eda8-f35d-4b0c-8a1d-f2348725d804";

const RECOVERY_URL =
  "https://mahdimohammadi1264-cmyk.github.io/mafia-night/";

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
let interfaceReady = false;
let recoveryMode = false;

const say = message => {
  const box = $("message");
  if (box) box.textContent = message;
};

function setGameVisible(visible) {
  const game = document.querySelector(".game");
  const phasePanel = $("phase")?.closest(".panel");

  if (game) game.hidden = !visible;
  if (phasePanel) phasePanel.hidden = !visible;
}

function authMessage(message) {
  const box = $("authMessage");
  if (box) box.textContent = message;
}

function createAuthInterface() {
  const lobby = $("lobby");

  if (!lobby) throw new Error("بخش ورود پیدا نشد.");

  const authBox = document.createElement("div");
  authBox.id = "authBox";

  authBox.innerHTML = `
    <h3>حساب کاربری Mafia Night</h3>

    <input
      id="authEmail"
      type="email"
      placeholder="ایمیل"
      autocomplete="email"
    >

    <input
      id="authPassword"
      type="password"
      placeholder="رمز عبور"
      autocomplete="current-password"
    >

    <button id="loginBtn" type="button">
      ورود به حساب
    </button>

    <button id="signupBtn" type="button">
      ساخت حساب جدید
    </button>

    <button id="forgotBtn" type="button">
      فراموشی رمز عبور
    </button>

    <button id="logoutBtn" type="button" hidden>
      خروج از حساب
    </button>

    <div id="recoveryBox" hidden>
      <h3>تعیین رمز عبور جدید</h3>

      <input
        id="newPassword"
        type="password"
        placeholder="رمز جدید"
        autocomplete="new-password"
      >

      <input
        id="confirmPassword"
        type="password"
        placeholder="تکرار رمز جدید"
        autocomplete="new-password"
      >

      <button id="savePasswordBtn" type="button">
        ثبت رمز جدید
      </button>
    </div>

    <p id="authMessage"></p>
  `;

  lobby.prepend(authBox);

  $("loginBtn").addEventListener("click", login);
  $("signupBtn").addEventListener("click", signup);
  $("logoutBtn").addEventListener("click", logout);
  $("forgotBtn").addEventListener("click", sendRecovery);
  $("savePasswordBtn").addEventListener("click", saveNewPassword);
}

function getCredentials() {
  return {
    email: $("authEmail").value.trim(),
    password: $("authPassword").value
  };
}

async function login() {
  const { email, password } = getCredentials();

  if (!email || !password) {
    authMessage("ایمیل و رمز عبور را وارد کنید.");
    return;
  }

  try {
    authMessage("در حال ورود...");

    const { error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    authMessage("ورود موفقیت‌آمیز بود.");

  } catch (error) {
    authMessage("خطا در ورود: " + error.message);
  }
}

async function signup() {
  const { email, password } = getCredentials();

  if (!email || !password) {
    authMessage("ایمیل و رمز عبور را وارد کنید.");
    return;
  }

  if (password.length < 8) {
    authMessage("رمز عبور باید حداقل ۸ کاراکتر باشد.");
    return;
  }

  try {
    authMessage("در حال ساخت حساب...");

    const { data, error } = await db.auth.signUp({
      email,
      password
    });

    if (error) throw error;

    if (data.session) {
      authMessage("حساب ساخته شد و وارد شدید.");
    } else {
      authMessage("حساب ساخته شد. ایمیل خود را بررسی کنید.");
    }

  } catch (error) {
    authMessage("خطا در ثبت‌نام: " + error.message);
  }
}

async function sendRecovery() {
  const email = $("authEmail").value.trim();

  if (!email) {
    authMessage("ابتدا ایمیل حساب خود را وارد کنید.");
    return;
  }

  try {
    authMessage("در حال ارسال لینک بازیابی...");

    const { error } = await db.auth.resetPasswordForEmail(
      email,
      {
        redirectTo: RECOVERY_URL
      }
    );

    if (error) throw error;

    authMessage("لینک بازیابی به ایمیل شما ارسال شد.");

  } catch (error) {
    authMessage("خطا در بازیابی: " + error.message);
  }
}

function showRecoveryForm() {
  recoveryMode = true;

  setGameVisible(false);

  $("authEmail").hidden = true;
  $("authPassword").hidden = true;

  $("loginBtn").hidden = true;
  $("signupBtn").hidden = true;
  $("forgotBtn").hidden = true;
  $("logoutBtn").hidden = true;

  $("recoveryBox").hidden = false;

  authMessage("رمز جدید خود را دو بار وارد کنید.");
}

async function saveNewPassword() {
  const password = $("newPassword").value;
  const confirm = $("confirmPassword").value;

  if (password.length < 8) {
    authMessage("رمز باید حداقل ۸ کاراکتر باشد.");
    return;
  }

  if (password !== confirm) {
    authMessage("دو رمز واردشده یکسان نیستند.");
    return;
  }

  try {
    authMessage("در حال ثبت رمز جدید...");

    const { data, error } = await db.auth.updateUser({
      password
    });

    if (error) throw error;

    recoveryMode = false;

    $("recoveryBox").hidden = true;
    $("newPassword").value = "";
    $("confirmPassword").value = "";

    authMessage("رمز جدید با موفقیت ثبت شد.");

    updateAuthInterface(data.user);

  } catch (error) {
    authMessage("خطا در تغییر رمز: " + error.message);
  }
}

async function logout() {
  try {
    const { error } = await db.auth.signOut();

    if (error) throw error;

    userId = null;
    roomId = null;
    roomCode = "";
    players = [];

    if (channel) {
      await db.removeChannel(channel);
      channel = null;
    }

    $("players").innerHTML = "";
    $("roomInfo").textContent = "کد اتاق: هنوز ساخته نشده";

    authMessage("از حساب خارج شدید.");

  } catch (error) {
    authMessage("خطا در خروج: " + error.message);
  }
}

function updateAuthInterface(user) {
  if (recoveryMode) return;

  const loggedIn = Boolean(user);

  $("authEmail").disabled = loggedIn;
  $("authPassword").hidden = loggedIn;

  $("loginBtn").hidden = loggedIn;
  $("signupBtn").hidden = loggedIn;
  $("forgotBtn").hidden = loggedIn;
  $("logoutBtn").hidden = !loggedIn;

  setGameVisible(loggedIn);

  if (loggedIn) {
    userId = user.id;

    const isOwner = userId === OWNER_ID;

    authMessage(
      isOwner
        ? "خوش آمدید، مالک اصلی Mafia Night."
        : "با موفقیت وارد حساب خود شدید."
    );

    if (!interfaceReady) {
      setupInterface();
      interfaceReady = true;
    }

    say("آماده ورود به بازی هستید.");

  } else {
    userId = null;
    authMessage("برای ورود به بازی ابتدا وارد حساب شوید.");
  }
}

function makeCode() {
  return Array.from(
    { length: 6 },
    () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[
      Math.floor(Math.random() * 32)
    ]
  ).join("");
}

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

async function createRoom() {
  const name = $("playerName").value.trim();

  if (!userId) {
    say("ابتدا وارد حساب شوید.");
    return;
  }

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

  if (!userId) {
    say("ابتدا وارد حساب شوید.");
    return;
  }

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

  const elements = players.map((player, index) => {
    const angle =
      2 * Math.PI * index / total - Math.PI / 2;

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

    return person;
  });

  container.replaceChildren(...elements);

  const count = $("count");
  if (count) {
    count.textContent = "تعداد بازیکنان: " + players.length;
  }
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

if ($("nightBtn")) {
  $("nightBtn").addEventListener("click", () => {
    $("phase").textContent = "مرحله: شب";
  });
}

if ($("dayBtn")) {
  $("dayBtn").addEventListener("click", () => {
    $("phase").textContent = "مرحله: روز";
  });
}

async function initialize() {
  try {
    createAuthInterface();

    setGameVisible(false);

    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    const url = new URL(window.location.href);
    const isRecovery =
      url.searchParams.get("type") === "recovery" ||
      window.location.hash.includes("type=recovery");

    if (isRecovery) {
      showRecoveryForm();
    } else {
      updateAuthInterface(data.session?.user || null);
    }

    db.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        showRecoveryForm();
        return;
      }

      updateAuthInterface(session?.user || null);
    });

  } catch (error) {
    authMessage("خطا در اتصال: " + error.message);
  }
}

initialize();
