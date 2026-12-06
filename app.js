
/* =========================================
   MAFIA NIGHT - APP.JS
   AUTH + LOBBY + ROOM + REALTIME
   GUNMAN LOCAL TEST MODE
   SUPABASE VERSION
   ========================================= */

// =========================================
// CONFIGURATION
// =========================================

const SUPABASE_URL =
  "https://gqpoxcoxnkeetdnsblfu.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_rRNG5_r8yDiaTcsF-E2yNA_RyGbOp4S";

const OWNER_ID = "9dd8eda8-f35d-4b0c-8a1d-f2348725d804";

const RECOVERY_URL =
  "https://mahdimohammadi1264-cmyk.github.io/mafia-night/";

const MAX_PLAYERS = 10;

// حالت آزمایشی محلی
const LOCAL_TEST_MODE = true;

// نقش‌های رسمی تفنگدار
const GUNMAN_ROLES = [
  "کارآگاه",
  "تکاور",
  "پزشک",
  "نگهبان",
  "تفنگدار",
  "شهروند ساده",
  "شهروند ساده",
  "رئیس مافیا",
  "ناتو",
  "گروگانگیر"
];

// =========================================
// GLOBAL STATE
// =========================================

const $ = id => document.getElementById(id);

let db = null;

let players = [];
let demoPlayers = [];

let roomCode = "";
let roomId = null;
let userId = null;

let channel = null;
let authListener = null;

let interfaceReady = false;
let recoveryMode = false;

let currentRoomState = null;

let startingGame = false;

let myRole = null;
let myRolePlayerId = null;

// وضعیت بازی آزمایشی
let localTestGameStarted = false;
let localTestRoles = {};
let demoPlayerCounter = 0;

// =========================================
// SUPABASE INITIALIZATION
// =========================================

function initializeSupabase() {
  if (!window.supabase?.createClient) {
    throw new Error(
      "کتابخانه Supabase بارگذاری نشده است."
    );
  }

  db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );
}

// =========================================
// MESSAGES
// =========================================

function say(message) {
  if ($("message")) {
    $("message").textContent = message;
  }
}

function authMessage(message) {
  if ($("authMessage")) {
    $("authMessage").textContent = message;
  }
}

// =========================================
// HTML VALIDATION
// =========================================

function checkElements(ids) {
  const missing = ids.filter(id => !$(id));

  if (missing.length) {
    throw new Error(
      "عناصر HTML پیدا نشدند: " +
      missing.join("، ")
    );
  }
}

// =========================================
// PLAYER HELPERS
// =========================================

function getDisplayPlayers() {
  return [
    ...players,
    ...demoPlayers
  ];
}

function getPlayerKey(player) {
  if (player.isDemo) {
    return "demo:" + player.id;
  }

  return "real:" + player.id;
}

function shuffleArray(array) {
  const result = [...array];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(
      Math.random() * (i + 1)
    );

    [result[i], result[j]] =
      [result[j], result[i]];
  }

  return result;
}

// =========================================
// VISIBILITY MANAGEMENT
// =========================================

function setGameVisible(visible) {
  const game = document.querySelector(".game");
  const phasePanel = $("phase")?.closest(".panel");

  if (game) game.hidden = !visible;

  if (phasePanel) {
    phasePanel.hidden = !visible;
  }
}

function setLobbyVisible(visible) {
  if ($("lobby")) {
    $("lobby").hidden = !visible;
  }
}

function setRoomVisible(visible) {
  if ($("roomPanel")) {
    $("roomPanel").hidden = !visible;
  }
}

function updateScreen() {
  const loggedIn = Boolean(userId);

  setLobbyVisible(loggedIn && !roomId);

  setRoomVisible(
    loggedIn && Boolean(roomId)
  );

  setGameVisible(
    loggedIn && Boolean(roomId)
  );
}

// =========================================
// AUTH INTERFACE
// =========================================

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
    const button = document.createElement("button");

    button.id = "forgotBtn";
    button.type = "button";
    button.textContent = "فراموشی رمز عبور";

    $("logoutBtn").insertAdjacentElement(
      "afterend",
      button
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

  $("loginBtn").onclick = login;
  $("signupBtn").onclick = signup;
  $("logoutBtn").onclick = logout;
  $("forgotBtn").onclick = sendRecovery;

  $("savePasswordBtn").onclick = saveNewPassword;
}

// =========================================
// LOGIN
// =========================================

async function login() {
  const email = $("email").value.trim();
  const password = $("password").value;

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

    authMessage(
      "خطا در ورود: " + error.message
    );
  }
}

// =========================================
// SIGNUP
// =========================================

async function signup() {
  const email = $("email").value.trim();
  const password = $("password").value;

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

    const { data, error } =
      await db.auth.signUp({
        email,
        password
      });

    if (error) throw error;

    if (data.session) {
      updateAuthInterface(data.user);

      authMessage(
        "حساب ساخته شد و وارد شدید."
      );

    } else {
      authMessage(
        "حساب ساخته شد. ایمیل خود را بررسی کنید."
      );
    }

  } catch (error) {
    console.error("SIGNUP ERROR:", error);

    authMessage(
      "خطا در ثبت‌نام: " + error.message
    );
  }
}

// =========================================
// PASSWORD RECOVERY
// =========================================

async function sendRecovery() {
  const email = $("email").value.trim();

  if (!email) {
    authMessage(
      "ابتدا ایمیل حساب خود را وارد کنید."
    );
    return;
  }

  try {
    authMessage("در حال ارسال لینک بازیابی...");

    const { error } =
      await db.auth.resetPasswordForEmail(
        email,
        {
          redirectTo: RECOVERY_URL
        }
      );

    if (error) throw error;

    authMessage(
      "لینک بازیابی به ایمیل شما ارسال شد."
    );

  } catch (error) {
    console.error("RECOVERY ERROR:", error);

    authMessage(
      "خطا در بازیابی: " + error.message
    );
  }
}

// =========================================
// SHOW RECOVERY FORM
// =========================================

function showRecoveryForm() {
  recoveryMode = true;

  setLobbyVisible(false);
  setRoomVisible(false);
  setGameVisible(false);

  [
    "email",
    "password",
    "loginBtn",
    "signupBtn",
    "forgotBtn",
    "logoutBtn"
  ].forEach(id => {
    if ($(id)) {
      $(id).hidden = true;
    }
  });

  if ($("recoveryBox")) {
    $("recoveryBox").hidden = false;
  }

  authMessage(
    "رمز جدید خود را دو بار وارد کنید."
  );
}

// =========================================
// SAVE NEW PASSWORD
// =========================================

async function saveNewPassword() {
  const password = $("newPassword").value;
  const confirm = $("confirmPassword").value;

  if (password.length < 8) {
    authMessage("رمز باید حداقل ۸ کاراکتر باشد.");
    return;
  }

  if (password !== confirm) {
    authMessage("دو رمز یکسان نیستند.");
    return;
  }

  try {
    authMessage("در حال ثبت رمز جدید...");

    const { data, error } =
      await db.auth.updateUser({
        password
      });

    if (error) throw error;

    recoveryMode = false;

    $("recoveryBox").hidden = true;

    $("newPassword").value = "";
    $("confirmPassword").value = "";

    restoreAuthControls();

    updateAuthInterface(data.user);

    authMessage(
      "رمز جدید با موفقیت ثبت شد."
    );

  } catch (error) {
    console.error("PASSWORD ERROR:", error);

    authMessage(
      "خطا در تغییر رمز: " + error.message
    );
  }
}

// =========================================
// RESTORE AUTH CONTROLS
// =========================================

function restoreAuthControls() {
  [
    "email",
    "password",
    "loginBtn",
    "signupBtn",
    "forgotBtn",
    "logoutBtn"
  ].forEach(id => {
    if ($(id)) {
      $(id).hidden = false;
    }
  });
}

// =========================================
// AUTH STATE
// =========================================

function updateAuthInterface(user) {
  if (recoveryMode) return;

  const loggedIn = Boolean(user);

  if ($("email")) {
    $("email").disabled = loggedIn;
  }

  if ($("password")) {
    $("password").hidden = loggedIn;
  }

  $("loginBtn").hidden = loggedIn;
  $("signupBtn").hidden = loggedIn;
  $("forgotBtn").hidden = loggedIn;
  $("logoutBtn").hidden = !loggedIn;

  if (loggedIn) {
    userId = user.id;

    if (!interfaceReady) {
      setupInterface();
      interfaceReady = true;
    }

    updateScreen();

    authMessage(
      userId === OWNER_ID
        ? "خوش آمدید، شاه Mafia Night"
        : "با موفقیت وارد حساب خود شدید."
    );

    say(
      roomId
        ? "به اتاق بازی متصل هستید."
        : "آماده ورود به بازی هستید."
    );

  } else {
    userId = null;

    updateScreen();

    authMessage(
      "برای ورود به بازی ابتدا وارد حساب شوید."
    );
  }
}

// =========================================
// RESET GAME STATE
// =========================================

function resetLocalGame() {
  startingGame = false;

  myRole = null;
  myRolePlayerId = null;

  localTestGameStarted = false;
  localTestRoles = {};

  demoPlayers = [];
  demoPlayerCounter = 0;
}

// =========================================
// LOGOUT
// =========================================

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

    currentRoomState = null;

    resetLocalGame();

    $("players")?.replaceChildren();

    if ($("codeLabel")) {
      $("codeLabel").textContent = "----";
    }

    if ($("count")) {
      $("count").textContent = "تعداد بازیکنان: 0";
    }

    updateAuthInterface(null);

    say("");
    authMessage("از حساب خارج شدید.");

  } catch (error) {
    console.error("LOGOUT ERROR:", error);

    authMessage(
      "خطا در خروج: " + error.message
    );
  }
}

// =========================================
// ROOM CODE
// =========================================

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

// =========================================
// GAME INTERFACE
// =========================================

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

  if ($("addDemo")) {
    $("addDemo").hidden = false;
    $("addDemo").onclick = addNineDemoPlayers;
  }

  if ($("copy")) {
    $("copy").onclick = copyRoomCode;
  }

  if ($("leaveRoom")) {
    $("leaveRoom").onclick = leaveRoom;
  }

  if ($("nightBtn")) {
    $("nightBtn").onclick = () => {
      say("تغییر فاز شب هنوز در نسخه آزمایشی پیاده‌سازی نشده است.");
    };
  }

  if ($("dayBtn")) {
    $("dayBtn").onclick = () => {
      say("تغییر فاز روز هنوز در نسخه آزمایشی پیاده‌سازی نشده است.");
    };
  }

  if ($("startGame")) {
    $("startGame").onclick = startGunmanGame;
  }

  updateScreen();
}

// =========================================
// ADD DEMO PLAYERS
// =========================================

function addNineDemoPlayers() {
  if (!LOCAL_TEST_MODE) {
    say("حالت آزمایشی غیرفعال است.");
    return;
  }

  if (!roomId || !userId) {
    say("ابتدا وارد یک اتاق شوید.");
    return;
  }

  if (localTestGameStarted) {
    say("بازی شروع شده است؛ افزودن بازیکن جدید ممکن نیست.");
    return;
  }

  if (currentRoomState?.status !== "waiting") {
    say("فقط در زمان انتظار می‌توانید بازیکن آزمایشی اضافه کنید.");
    return;
  }

  if (currentRoomState?.host_id !== userId) {
    say("فقط میزبان می‌تواند بازیکنان آزمایشی اضافه کند.");
    return;
  }

  const currentCount = getDisplayPlayers().length;

  const remaining = MAX_PLAYERS - currentCount;

  if (remaining <= 0) {
    say("ظرفیت ۱۰ نفر تکمیل است.");
    return;
  }

  const demoNames = [
    "بازیکن آزمایشی ۱",
    "بازیکن آزمایشی ۲",
    "بازیکن آزمایشی ۳",
    "بازیکن آزمایشی ۴",
    "بازیکن آزمایشی ۵",
    "بازیکن آزمایشی ۶",
    "بازیکن آزمایشی ۷",
    "بازیکن آزمایشی ۸",
    "بازیکن آزمایشی ۹"
  ];

  for (let i = 0; i < remaining; i++) {
    demoPlayerCounter++;

    demoPlayers.push({
      id: "test-" + demoPlayerCounter,
      user_id: null,
      nickname:
        demoNames[demoPlayerCounter - 1] ||
        "بازیکن آزمایشی " + demoPlayerCounter,
      is_host: false,
      isDemo: true
    });
  }

  renderPlayers();

  say(
    remaining +
    " بازیکن آزمایشی اضافه شد. تعداد بازیکنان: " +
    getDisplayPlayers().length +
    "/10"
  );
}

// =========================================
// CLEAR DEMO PLAYERS
// =========================================

function clearDemoPlayers() {
  if (localTestGameStarted) {
    say("برای پاک کردن بازیکنان آزمایشی، ابتدا اتاق را ترک کنید.");
    return;
  }

  demoPlayers = [];
  demoPlayerCounter = 0;

  renderPlayers();

  say("بازیکنان آزمایشی پاک شدند.");
}

// =========================================
// START GUNMAN LOCAL TEST GAME
// =========================================

async function startGunmanGame() {
  if (!roomId || !userId || startingGame) {
    return;
  }

  if (!LOCAL_TEST_MODE) {
    say("حالت آزمایشی فعال نیست.");
    return;
  }

  const requestedRoomId = roomId;
  const button = $("startGame");

  try {
    startingGame = true;

    if (button) {
      button.disabled = true;
      button.textContent = "در حال شروع...";
    }

    say("در حال بررسی شرایط شروع بازی...");

    // بررسی اطلاعات اتاق از دیتابیس
    const { data: room, error: roomError } =
      await db
        .from("rooms")
        .select("id, host_id, status")
        .eq("id", requestedRoomId)
        .single();

    if (roomError) throw roomError;

    if (room.host_id !== userId) {
      throw new Error(
        "فقط میزبان اتاق می‌تواند بازی را شروع کند."
      );
    }

    if (room.status !== "waiting") {
      throw new Error(
        "اتاق در وضعیت انتظار نیست."
      );
    }

    if (roomId !== requestedRoomId) return;

    const allPlayers = getDisplayPlayers();

    if (allPlayers.length !== MAX_PLAYERS) {
      throw new Error(
        "برای شروع دقیقاً ۱۰ بازیکن لازم است. تعداد فعلی: " +
        allPlayers.length
      );
    }

    // کنترل نقش‌ها
    if (GUNMAN_ROLES.length !== MAX_PLAYERS) {
      throw new Error(
        "تعداد نقش‌ها با ظرفیت بازی برابر نیست."
      );
    }

    say("در حال تقسیم تصادفی نقش‌ها...");

    const shuffledRoles = shuffleArray(GUNMAN_ROLES);

    localTestRoles = {};

    allPlayers.forEach((player, index) => {
      const key = getPlayerKey(player);

      localTestRoles[key] = shuffledRoles[index];
    });

    // ذخیره نقش میزبان برای نمایش اختصاصی
    const myPlayer = players.find(
      player => player.user_id === userId
    );

    if (myPlayer) {
      myRole = localTestRoles[
        getPlayerKey(myPlayer)
      ];

      myRolePlayerId = myPlayer.id;
    }

    // شروع بازی فقط در مرورگر میزبان
    localTestGameStarted = true;

    currentRoomState = {
      ...room,
      status: "playing",
      phase: "night",
      day: 1,
      local_test: true
    };

    renderPlayers();

    updateGameState();

    say(
      "بازی آزمایشی تفنگدار شروع شد. نقش‌ها به‌صورت تصادفی تقسیم شدند."
    );

  } catch (error) {
    console.error("START GAME ERROR:", error);

    say(
      "خطا در شروع بازی: " + error.message
    );

  } finally {
    startingGame = false;

    if (roomId === requestedRoomId) {
      updateGameState();
    }
  }
}

// =========================================
// LOAD ROOM STATE
// =========================================

async function loadRoomState() {
  if (!roomId) return;

  // جلوگیری از بازنویسی وضعیت آزمایشی توسط دیتابیس
  if (localTestGameStarted) {
    updateGameState();
    return;
  }

  const currentRoom = roomId;

  const { data, error } = await db
    .from("rooms")
    .select("*")
    .eq("id", currentRoom)
    .single();

  if (error) {
    console.error("ROOM STATE ERROR:", error);

    say(
      "خطا در دریافت وضعیت بازی: " + error.message
    );

    return;
  }

  if (roomId !== currentRoom) return;

  currentRoomState = data;

  await loadPlayers();
}

// =========================================
// LOAD MY ROLE
// =========================================

async function loadMyRole(player) {
  myRole = null;
  myRolePlayerId = null;

  if (
    !player ||
    !player.id ||
    !roomId ||
    !userId ||
    currentRoomState?.status !== "playing"
  ) {
    return;
  }

  const currentRoom = roomId;
  const currentPlayerId = player.id;

  const { data, error } = await db
    .from("game_roles")
    .select("role")
    .eq("room_id", currentRoom)
    .eq("player_id", currentPlayerId)
    .maybeSingle();

  if (error) {
    console.error("LOAD MY ROLE ERROR:", error);
    return;
  }

  if (
    roomId !== currentRoom ||
    userId !== player.user_id
  ) {
    return;
  }

  if (data) {
    myRole = data.role;
    myRolePlayerId = currentPlayerId;
  }
}

// =========================================
// GAME STATE UI
// =========================================

function updateGameState() {
  if (!currentRoomState) return;

  const room = currentRoomState;

  const phaseNames = {
    waiting: "انتظار",
    night: "شب",
    day: "روز",
    finished: "پایان بازی"
  };

  if ($("phase")) {
    $("phase").textContent =
      "مرحله: " +
      (phaseNames[room.phase] || room.phase);
  }

  const totalPlayers = getDisplayPlayers().length;

  const isHost = room.host_id === userId;
  const isWaiting = room.status === "waiting";

  if ($("startGame")) {
    $("startGame").hidden =
      !isHost || !isWaiting || localTestGameStarted;

    $("startGame").disabled =
      !isHost ||
      !isWaiting ||
      startingGame ||
      totalPlayers !== MAX_PLAYERS;

    $("startGame").textContent = startingGame
      ? "در حال شروع..."
      : totalPlayers === MAX_PLAYERS
        ? "شروع بازی"
        : "انتظار برای ۱۰ بازیکن (" +
          totalPlayers + "/10)";
  }

  if ($("addDemo")) {
    $("addDemo").hidden =
      !LOCAL_TEST_MODE ||
      !isHost ||
      !isWaiting ||
      localTestGameStarted;

    $("addDemo").disabled =
      totalPlayers >= MAX_PLAYERS;
  }

  if (localTestGameStarted) {
    say("بازی آزمایشی تفنگدار در حال اجرا است.");
    return;
  }

  if (room.status === "playing") {
    say("بازی تفنگدار در حال اجرا است.");
  }

  if (room.status === "finished") {
    say("بازی به پایان رسیده است.");
  }
}

// =========================================
// CREATE ROOM
// =========================================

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

  if (roomId) {
    say("ابتدا از اتاق فعلی خارج شوید.");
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

    const { error: playerError } = await db
      .from("players")
      .insert({
        room_id: room.id,
        user_id: userId,
        nickname: name,
        is_host: true
      });

    if (playerError) {
      await db
        .from("rooms")
        .delete()
        .eq("id", room.id);

      throw playerError;
    }

    roomId = room.id;
    roomCode = room.code;

    currentRoomState = room;

    resetLocalGame();

    showRoom(roomCode);

    await Promise.all([
      loadPlayers(),
      loadRoomState()
    ]);

    subscribePlayers();

    say("اتاق با موفقیت ساخته شد.");

  } catch (error) {
    console.error("CREATE ROOM ERROR:", error);

    say(
      "خطا در ساخت اتاق: " + error.message
    );
  }
}

// =========================================
// JOIN ROOM
// =========================================

async function joinRoom() {
  const name = $("nickname").value.trim();

  const code =
    $("roomCode").value.trim().toUpperCase();

  if (!userId) {
    say("ابتدا وارد حساب شوید.");
    return;
  }

  if (!name || !code) {
    say("نام و کد اتاق را وارد کنید.");
    return;
  }

  if (roomId) {
    say("ابتدا از اتاق فعلی خارج شوید.");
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

    const { data: existingPlayers, error: listError } =
      await db
        .from("players")
        .select("id")
        .eq("room_id", room.id);

    if (listError) throw listError;

    const alreadyJoined = await db
      .from("players")
      .select("id")
      .eq("room_id", room.id)
      .eq("user_id", userId)
      .maybeSingle();

    if (alreadyJoined.error) {
      throw alreadyJoined.error;
    }

    if (
      !alreadyJoined.data &&
      (existingPlayers?.length || 0) >= MAX_PLAYERS
    ) {
      say("ظرفیت این اتاق تکمیل شده است.");
      return;
    }

    const { error: playerError } = await db
      .from("players")
      .upsert(
        {
          room_id: room.id,
          user_id: userId,
          nickname: name,
          is_host: room.host_id === userId
        },
        {
          onConflict: "room_id,user_id"
        }
      );

    if (playerError) throw playerError;

    roomId = room.id;
    roomCode = room.code;

    currentRoomState = room;

    resetLocalGame();

    showRoom(roomCode);

    await Promise.all([
      loadPlayers(),
      loadRoomState()
    ]);

    subscribePlayers();

    say("با موفقیت وارد اتاق شدید.");

  } catch (error) {
    console.error("JOIN ROOM ERROR:", error);

    say(
      "خطا در ورود به اتاق: " + error.message
    );
  }
}

// =========================================
// SHOW ROOM
// =========================================

function showRoom(code) {
  roomCode = code;

  setLobbyVisible(false);
  setRoomVisible(true);
  setGameVisible(true);

  if ($("roomInfo")) {
    $("roomInfo").textContent = "اتاق بازی";
  }

  if ($("codeLabel")) {
    $("codeLabel").textContent = code;
  }

  if ($("roomCode")) {
    $("roomCode").value = code;
  }

  if ($("phase")) {
    $("phase").textContent = "مرحله: انتظار";
  }
}

// =========================================
// COPY ROOM CODE
// =========================================

async function copyRoomCode() {
  if (!roomCode) {
    say("هنوز وارد اتاق نشده‌اید.");
    return;
  }

  try {
    await navigator.clipboard.writeText(roomCode);

    say("کد اتاق کپی شد.");

  } catch (error) {
    console.error("COPY ERROR:", error);

    say("کپی خودکار امکان‌پذیر نیست.");
  }
}

// =========================================
// LEAVE ROOM
// =========================================

async function leaveRoom() {
  if (!roomId || !userId) return;

  try {
    say("در حال خروج از اتاق...");

    if (channel) {
      await db.removeChannel(channel);
      channel = null;
    }

    const currentRoom = roomId;

    const { error } = await db
      .from("players")
      .delete()
      .eq("room_id", currentRoom)
      .eq("user_id", userId);

    if (error) throw error;

    roomId = null;
    roomCode = "";

    players = [];

    currentRoomState = null;

    resetLocalGame();

    $("players")?.replaceChildren();

    if ($("codeLabel")) {
      $("codeLabel").textContent = "----";
    }

    if ($("count")) {
      $("count").textContent = "تعداد بازیکنان: 0";
    }

    setRoomVisible(false);
    setGameVisible(false);
    setLobbyVisible(true);

    say("از اتاق خارج شدید.");

  } catch (error) {
    console.error("LEAVE ROOM ERROR:", error);

    say(
      "خطا در خروج از اتاق: " + error.message
    );
  }
}

// =========================================
// LOAD PLAYERS
// =========================================

async function loadPlayers() {
  if (!roomId) return;

  const currentRoom = roomId;

  const { data, error } = await db
    .from("players")
    .select("*")
    .eq("room_id", currentRoom)
    .order("joined_at", {
      ascending: true
    });

  if (error) {
    console.error("LOAD PLAYERS ERROR:", error);

    say(
      "خطا در دریافت بازیکنان: " + error.message
    );

    return;
  }

  if (roomId !== currentRoom) return;

  players = data || [];

  // در حالت آزمایشی نقش‌های محلی حفظ می‌شوند
  if (!localTestGameStarted) {
    const myPlayer = players.find(
      player => player.user_id === userId
    );

    if (currentRoomState?.status === "playing") {
      if (
        myPlayer &&
        myRolePlayerId !== myPlayer.id
      ) {
        await loadMyRole(myPlayer);

      } else if (!myPlayer) {
        myRole = null;
        myRolePlayerId = null;
      }
    } else {
      myRole = null;
      myRolePlayerId = null;
    }
  }

  if (roomId !== currentRoom) return;

  renderPlayers();
  updateGameState();
}

// =========================================
// RENDER PLAYERS
// =========================================

function renderPlayers() {
  const container = $("players");

  if (!container) return;

  const displayPlayers = getDisplayPlayers();

  const elements = displayPlayers.map(
    (player, index) => {

      const angle =
        (2 * Math.PI * index / MAX_PLAYERS) -
        Math.PI / 2;

      const x =
        50 + 43 * Math.cos(angle);

      const y =
        50 + 43 * Math.sin(angle);

      const person = document.createElement("div");

      person.className = player.isDemo
        ? "person demo-person"
        : "person";

      person.style.left = x + "%";
      person.style.top = y + "%";

      const seat = document.createElement("div");

      seat.className =
        player.is_host
          ? "seat host"
          : "seat";

      seat.textContent = index + 1;

      const name = document.createElement("div");

      name.className = "name";

      name.textContent =
        player.nickname || "بازیکن";

      person.append(seat, name);

      // نمایش نقش تمام بازیکنان در تست محلی
      if (
        localTestGameStarted &&
        localTestRoles[getPlayerKey(player)]
      ) {
        const role = document.createElement("div");

        role.className = "player-role";

        role.textContent =
          localTestRoles[getPlayerKey(player)];

        person.appendChild(role);
      }

      // نمایش نقش خود بازیکن در بازی واقعی
      else if (
        !localTestGameStarted &&
        currentRoomState?.status === "playing" &&
        player.user_id === userId &&
        player.id === myRolePlayerId &&
        myRole
      ) {
        const role = document.createElement("div");

        role.className = "player-role";
        role.textContent = myRole;

        person.appendChild(role);
      }

      return person;
    }
  );

  container.replaceChildren(...elements);

  if ($("count")) {
    $("count").textContent =
      "تعداد بازیکنان: " +
      displayPlayers.length +
      "/" + MAX_PLAYERS;
  }

  updateGameState();
}

// =========================================
// REALTIME
// =========================================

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

    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "rooms",
        filter: "id=eq." + subscribedRoom
      },
      () => {
        if (roomId === subscribedRoom) {
          loadRoomState();
        }
      }
    )

    .subscribe(status => {
      console.log("ROOM REALTIME:", status);

      if (
        status === "SUBSCRIBED" &&
        !localTestGameStarted
      ) {
        loadRoomState();
      }
    });
}

// =========================================
// INITIALIZATION
// =========================================

async function initialize() {
  try {
    checkElements([
      "authBox",
      "email",
      "password",
      "loginBtn",
      "signupBtn",
      "logoutBtn",
      "lobby",
      "roomPanel",
      "players"
    ]);

    initializeSupabase();

    createAuthInterface();

    setLobbyVisible(false);
    setRoomVisible(false);
    setGameVisible(false);

    const url = new URL(window.location.href);

    const isRecovery =
      url.searchParams.get("type") === "recovery" ||
      window.location.hash.includes("type=recovery");

    const { data, error } =
      await db.auth.getSession();

    if (error) throw error;

    if (isRecovery) {
      showRecoveryForm();

    } else {
      updateAuthInterface(
        data.session?.user || null
      );
    }

    if (authListener) {
      authListener.subscription.unsubscribe();
    }

    const result =
      db.auth.onAuthStateChange(
        (event, session) => {

          if (event === "PASSWORD_RECOVERY") {
            showRecoveryForm();
            return;
          }

          if (!recoveryMode) {
            updateAuthInterface(
              session?.user || null
            );
          }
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

// =========================================
// START APPLICATION
// =========================================

if (document.readyState === "loading") {

  document.addEventListener(
    "DOMContentLoaded",
    initialize,
    {
      once: true
    }
  );

} else {

  initialize();

}
