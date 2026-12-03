
const SUPABASE_URL = "https://gqpoxcoxnkeetdnsblfu.supabase.co";
const SUPABASE_KEY = "sb_publishable_rRNG5_r8yDiaTcsF-E2yNA_RyGbOp4S";

const OWNER_ID = "9dd8eda8-f35d-4b0c-8a1d-f2348725d804";

const RECOVERY_URL =
  "https://mahdimohammadi1264-cmyk.github.io/mafia-night/";

const $ = id => document.getElementById(id);

let db = null;
let players = [];
let roomCode = "";
let roomId = null;
let userId = null;
let channel = null;
let interfaceReady = false;
let recoveryMode = false;
let authListener = null;

// -----------------------------
// INITIALIZE SUPABASE
// -----------------------------

function initializeSupabase() {
  if (!window.supabase ||
      typeof window.supabase.createClient !== "function") {
    throw new Error(
      "کتابخانه Supabase بارگذاری نشده است. اتصال اینترنت و CDN را بررسی کنید."
    );
  }

  db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );
}

// -----------------------------
// MESSAGE FUNCTIONS
// -----------------------------

function say(message) {
  const box = $("message");
  if (box) box.textContent = message;
}

function authMessage(message) {
  const box = $("authMessage");
  if (box) box.textContent = message;
}

// -----------------------------
// HTML VALIDATION
// -----------------------------

function checkElements(ids) {
  const missing = ids.filter(id => !$(id));

  if (missing.length) {
    throw new Error(
      "عناصر زیر در HTML پیدا نشدند: " +
      missing.join("، ")
    );
  }
}

// -----------------------------
// VISIBILITY
// -----------------------------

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

// -----------------------------
// AUTH INTERFACE
// -----------------------------

function createAuthInterface() {
  checkElements([
    "authBox",
    "email",
    "password",
    "loginBtn",
    "signupBtn",
    "logoutBtn"
  ]);

  if (!$("forgotBtn")) {
    const forgot = document.createElement("button");

    forgot.id = "forgotBtn";
    forgot.type = "button";
    forgot.textContent = "فراموشی رمز عبور";

    $("logoutBtn").insertAdjacentElement(
      "afterend",
      forgot
    );
  }

  if (!$("authMessage")) {
    const message = document.createElement("p");
    message.id = "authMessage";
    $("authBox").appendChild(message);
  }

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

    $("authBox").appendChild(recovery);
  }

  // جلوگیری از اتصال دوباره رویدادها
  $("loginBtn").onclick = login;
  $("signupBtn").onclick = signup;
  $("logoutBtn").onclick = logout;
  $("forgotBtn").onclick = sendRecovery;
  $("savePasswordBtn").onclick = saveNewPassword;
}

// -----------------------------
// GET CREDENTIALS
// -----------------------------

function getCredentials() {
  return {
    email: $("email").value.trim(),
    password: $("password").value
  };
}

// -----------------------------
// LOGIN
// -----------------------------

async function login() {
  if (!db) {
    authMessage("اتصال پایگاه داده برقرار نیست.");
    return;
  }

  const { email, password } = getCredentials();

  if (!email || !password) {
    authMessage("ایمیل و رمز عبور را وارد کنید.");
    return;
  }

  try {
    authMessage("در حال ورود...");

    const { data, error } =
      await db.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    updateAuthInterface(data.user);

    authMessage("ورود موفقیت‌آمیز بود.");

  } catch (error) {
    console.error("LOGIN ERROR:", error);

    authMessage("خطا در ورود: " + error.message);
  }
}

// -----------------------------
// SIGNUP
// -----------------------------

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
      updateAuthInterface(data.user);
      authMessage("حساب ساخته شد و وارد شدید.");
    } else {
      authMessage(
        "حساب ساخته شد. ایمیل خود را برای تأیید بررسی کنید."
      );
    }

  } catch (error) {
    console.error("SIGNUP ERROR:", error);
    authMessage("خطا در ثبت‌نام: " + error.message);
  }
}

// -----------------------------
// PASSWORD RECOVERY
// -----------------------------

async function sendRecovery() {
  const email = $("email").value.trim();

  if (!email) {
    authMessage("ابتدا ایمیل حساب خود را وارد کنید.");
    return;
  }

  try {
    authMessage("در حال ارسال لینک بازیابی...");

    const { error } =
      await db.auth.resetPasswordForEmail(email, {
        redirectTo: RECOVERY_URL
      });

    if (error) throw error;

    authMessage("لینک بازیابی به ایمیل شما ارسال شد.");

  } catch (error) {
    console.error("RECOVERY ERROR:", error);
    authMessage("خطا در بازیابی: " + error.message);
  }
}

function showRecoveryForm() {
  recoveryMode = true;

  setGameVisible(false);
  setRoomVisible(false);

  [
    "email",
    "password",
    "loginBtn",
    "signupBtn",
    "forgotBtn",
    "logoutBtn"
  ].forEach(id => {
    if ($(id)) $(id).hidden = true;
  });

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

    const { data, error } =
      await db.auth.updateUser({ password });

    if (error) throw error;

    recoveryMode = false;

    $("recoveryBox").hidden = true;
    $("newPassword").value = "";
    $("confirmPassword").value = "";

    updateAuthInterface(data.user);

    authMessage("رمز جدید با موفقیت ثبت شد.");

  } catch (error) {
    console.error("PASSWORD UPDATE ERROR:", error);
    authMessage("خطا در تغییر رمز: " + error.message);
  }
}

// -----------------------------
// LOGOUT
// -----------------------------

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

    $("players")?.replaceChildren();

    setRoomVisible(false);
    setGameVisible(false);

    updateAuthInterface(null);

    authMessage("از حساب خارج شدید.");

  } catch (error) {
    console.error("LOGOUT ERROR:", error);
    authMessage("خطا در خروج: " + error.message);
  }
}

// -----------------------------
// AUTH STATE
// -----------------------------

function updateAuthInterface(user) {
  if (recoveryMode) return;

  const loggedIn = Boolean(user);

  $("email").disabled = loggedIn;
  $("password").disabled = false;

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

// -----------------------------
// ROOM CODE
// -----------------------------

function makeCode() {
  const characters =
    "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  return Array.from(
    { length: 6 },
    () => characters[
      Math.floor(Math.random() * characters.length)
    ]
  ).join("");
}

// -----------------------------
// GAME INTERFACE
// -----------------------------

function setupInterface() {
  checkElements([
    "create",
    "join",
    "nickname",
    "roomCode",
    "players"
  ]);

  const nickname = $("nickname");
  const hiddenName = $("playerName");

  if (hiddenName) {
    hiddenName.value = nickname.value;

    nickname.addEventListener("input", () => {
      hiddenName.value = nickname.value;
    });
  }

  $("create").onclick = createRoom;
  $("join").onclick = joinRoom;

  if ($("copy")) {
    $("copy").onclick = async () => {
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
    };
  }

  if ($("leaveRoom")) {
    $("leaveRoom").onclick = leaveRoom;
  }

  if ($("nightBtn")) {
    $("nightBtn").onclick = () => {
      $("phase").textContent = "مرحله: شب";
    };
  }

  if ($("dayBtn")) {
    $("dayBtn").onclick = () => {
      $("phase").textContent = "مرحله: روز";
    };
  }
}

// -----------------------------
// CREATE ROOM
// -----------------------------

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

    const code = makeCode();

    const { data: room, error } = await db
      .from("rooms")
      .insert({
        code,
        host_id: userId,
        status: "waiting"
      })
      .select()
      .single();

    if (error) throw error;

    roomId = room.id;
    roomCode = room.code;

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
    console.error("CREATE ROOM ERROR:", error);
    say("خطا در ساخت اتاق: " + error.message);
  }
}

// -----------------------------
// JOIN ROOM
// -----------------------------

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
    console.error("JOIN ROOM ERROR:", error);
    say("خطا در ورود به اتاق: " + error.message);
  }
}

// -----------------------------
// SHOW ROOM
// -----------------------------

function showRoom(code) {
  roomCode = code;

  setRoomVisible(true);

  $("roomInfo").textContent = "اتاق بازی";
  $("codeLabel").textContent = code;
  $("roomCode").value = code;
}

// -----------------------------
// LEAVE ROOM
// -----------------------------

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
    console.error("LEAVE ROOM ERROR:", error);
    say("خطا در خروج از اتاق: " + error.message);
  }
}

// -----------------------------
// LOAD PLAYERS
// -----------------------------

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

// -----------------------------
// RENDER PLAYERS
// -----------------------------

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

// -----------------------------
// REALTIME
// -----------------------------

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
    .subscribe(status => {
      console.log("ROOM REALTIME:", status);
    });
}

// -----------------------------
// INITIALIZE APPLICATION
// -----------------------------

async function initialize() {
  try {
    checkElements([
      "authBox",
      "email",
      "password",
      "loginBtn",
      "signupBtn",
      "logoutBtn"
    ]);

    initializeSupabase();

    createAuthInterface();

    setGameVisible(false);
    setRoomVisible(false);

    const url = new URL(window.location.href);

    const isRecovery =
      url.searchParams.get("type") === "recovery" ||
      window.location.hash.includes("type=recovery");

    if (isRecovery) {
      showRecoveryForm();
    }

    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    if (!isRecovery) {
      updateAuthInterface(data.session?.user || null);
    }

    if (authListener) {
      authListener.subscription.unsubscribe();
    }

    const result = db.auth.onAuthStateChange(
      (event, session) => {
        if (event === "PASSWORD_RECOVERY") {
          showRecoveryForm();
          return;
        }

        if (recoveryMode) return;

        updateAuthInterface(session?.user || null);
      }
    );

    authListener = result.data;

    console.log("MAFIA NIGHT INITIALIZED");

  } catch (error) {
    console.error("INITIALIZATION ERROR:", error);

    authMessage(
      "خطا در راه‌اندازی: " + error.message
    );
  }
}

// -----------------------------
// START
// -----------------------------

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initialize,
    { once: true }
  );
} else {
  initialize();
}
