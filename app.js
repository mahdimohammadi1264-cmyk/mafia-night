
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

const authMessage = message => {
  const box = $("authMessage");
  if (box) box.textContent = message;
};

function setGameVisible(visible) {
  const game = document.querySelector(".game");
  const phasePanel = $("phase")?.closest(".panel");

  if (game) game.hidden = !visible;
  if (phasePanel) phasePanel.hidden = !visible;
}

function setRoomVisible(visible) {
  const panel = $("roomPanel");
  if (panel) panel.hidden = !visible;
}

function createAuthInterface() {
  const authBox = $("authBox");

  if (!authBox) {
    throw new Error("بخش حساب کاربری در HTML پیدا نشد.");
  }

  // استفاده از فرم ورود موجود در HTML
  const email = $("email");
  const password = $("password");

  if (!email || !password) {
    throw new Error("فیلد ایمیل یا رمز عبور پیدا نشد.");
  }

  // افزودن دکمه فراموشی رمز
  if (!$("forgotBtn")) {
    const forgot = document.createElement("button");
    forgot.id = "forgotBtn";
    forgot.type = "button";
    forgot.textContent = "فراموشی رمز عبور";

    $("logoutBtn").insertAdjacentElement("afterend", forgot);
  }

  // افزودن پیام حساب
  if (!$("authMessage")) {
    const message = document.createElement("p");
    message.id = "authMessage";
    authBox.appendChild(message);
  }

  // افزودن فرم بازیابی رمز
  if (!$("recoveryBox")) {
    const recovery = document.createElement("div");

    recovery.id = "recoveryBox";
    recovery.hidden = true;

    recovery.innerHTML = `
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
    `;

    authBox.appendChild(recovery);
  }

  $("loginBtn").addEventListener("click", login);
  $("signupBtn").addEventListener("click", signup);
  $("logoutBtn").addEventListener("click", logout);
  $("forgotBtn").addEventListener("click", sendRecovery);
  $("savePasswordBtn").addEventListener("click", saveNewPassword);
}

function getCredentials() {
  return {
    email: $("email").value.trim(),
    password: $("password").value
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

    authMessage(
      data.session
        ? "حساب ساخته شد و وارد شدید."
        : "حساب ساخته شد. ایمیل خود را بررسی کنید."
    );

  } catch (error) {
    authMessage("خطا در ثبت‌نام: " + error.message);
  }
}

async function sendRecovery() {
  const email = $("email").value.trim();

  if (!email) {
    authMessage("ابتدا ایمیل حساب خود را وارد کنید.");
    return;
  }

  try {
    authMessage("در حال ارسال لینک بازیابی...");

    const { error } = await db.auth.resetPasswordForEmail(
      email,
      { redirectTo: RECOVERY_URL }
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
  setRoomVisible(false);

  $("email").hidden = true;
  $("password").hidden = true;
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

    updateAuthInterface(data.user);

    authMessage("رمز جدید با موفقیت ثبت شد.");

  } catch (error) {
    authMessage("خطا در تغییر رمز: " + error.message);
  }
}

async function logout() {
  try {
    const { error } = await db.auth.signOut();

    if (error) throw error;

    if (channel) {
      await db.removeChannel(channel);
      channel = null;
    }

    userId = null;
    roomId = null;
    roomCode = "";
    players = [];

    $("players").replaceChildren();

    setRoomVisible(false);
    setGameVisible(false);

    authMessage("از حساب خارج شدید.");

  } catch (error) {
    authMessage("خطا در خروج: " + error.message);
  }
}

function updateAuthInterface(user) {
  if (recoveryMode) return;

  const loggedIn = Boolean(user);

  $("email").disabled = loggedIn;
  $("password").hidden = loggedIn;

  $("loginBtn").hidden = loggedIn;
  $("signupBtn").hidden = loggedIn;
  $("forgotBtn").hidden = loggedIn;
  $("logoutBtn").hidden = !loggedIn;

  setGameVisible(loggedIn);

  if (loggedIn) {
    userId = user.id;

    authMessage(
      userId === OWNER_ID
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
  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  return Array.from(
    { length: 6 },
    () => characters[
      Math.floor(Math.random() * characters.length)
    ]
  ).join("");
}

function setupInterface() {
  const createButton = $("create");
  const joinButton = $("join");
  const nickname = $("nickname");
  const codeInput = $("roomCode");

  if (!createButton || !joinButton || !nickname || !codeInput) {
    throw new Error("ساختار اتاق در HTML پیدا نشد.");
  }

  // اتصال نام بازیکن
  const hiddenName = $("playerName");

  if (hiddenName) {
    hiddenName.value = nickname.value;

    nickname.addEventListener("input", () => {
      hiddenName.value = nickname.value;
    });
  }

  // اتصال دکمه‌های موجود
  createButton.addEventListener("click", createRoom);
  joinButton.addEventListener("click", joinRoom);

  // کپی کد اتاق
  $("copy")?.addEventListener("click", async () => {
    if (!roomCode) {
      say("هنوز وارد اتاق نشده‌اید.");
      return;
    }

    try {
      await navigator.clipboard.writeText(roomCode);
      say("کد اتاق کپی شد.");
    } catch {
      say("کپی خودکار امکان‌پذیر نیست.");
    }
  });

  // خروج از اتاق
  $("leaveRoom")?.addEventListener("click", leaveRoom);
}

async function createRoom() {
  const name = $("nickname").value.trim();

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

    showRoom(roomCode);

    await loadPlayers();
    subscribePlayers();

    say("اتاق با موفقیت ساخته شد.");

  } catch (error) {
    say("خطا در ساخت اتاق: " + error.message);
  }
}

async function joinRoom() {
  const name = $("nickname").value.trim();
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

    showRoom(roomCode);

    await loadPlayers();
    subscribePlayers();

    say("با موفقیت وارد اتاق شدید.");

  } catch (error) {
    say("خطا در ورود: " + error.message);
  }
}

function showRoom(code) {
  roomCode = code;

  setRoomVisible(true);

  $("roomInfo").textContent = "اتاق بازی";
  $("codeLabel").textContent = code;
  $("roomCode").value = code;
}

async function leaveRoom() {
  if (!roomId || !userId) return;

  try {
    say("در حال خروج از اتاق...");

    if (channel) {
      await db.removeChannel(channel);
      channel = null;
    }

    const { error } = await db
      .from("players")
      .delete()
      .eq("room_id", roomId)
      .eq("user_id", userId);

    if (error) throw error;

    roomId = null;
    roomCode = "";
    players = [];

    $("players").replaceChildren();
    $("codeLabel").textContent = "----";
    $("count").textContent = "تعداد بازیکنان: 0";

    setRoomVisible(false);

    say("از اتاق خارج شدید.");

  } catch (error) {
    say("خطا در خروج از اتاق: " + error.message);
  }
}

async function loadPlayers() {
  if (!roomId) return;

  const currentRoom = roomId;

  const { data, error } = await db
    .from("players")
    .select("*")
    .eq("room_id", currentRoom)
    .order("joined_at", { ascending: true });

  if (error) {
    say("خطا در دریافت بازیکنان: " + error.message);
    return;
  }

  if (roomId !== currentRoom) return;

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
    count.textContent =
      "تعداد بازیکنان: " + players.length;
  }
}

function subscribePlayers() {
  if (!roomId) return;

  if (channel) {
    db.removeChannel(channel);
    channel = null;
  }

  const subscribedRoom = roomId;

  channel = db
    .channel("room-" + subscribedRoom)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "players",
        filter: "room_id=eq." + subscribedRoom
      },
      () => {
        if (roomId === subscribedRoom) {
          loadPlayers();
        }
      }
    )
    .subscribe();
}

// کنترل شب و روز
$("nightBtn")?.addEventListener("click", () => {
  $("phase").textContent = "مرحله: شب";
});

$("dayBtn")?.addEventListener("click", () => {
  $("phase").textContent = "مرحله: روز";
});

async function initialize() {
  try {
    createAuthInterface();

    setGameVisible(false);
    setRoomVisible(false);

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
