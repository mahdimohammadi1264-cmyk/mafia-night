
* {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
}

body {
    font-family: Arial, sans-serif;
    background: radial-gradient(circle, #292929, #080808);
    color: #fff;
    min-height: 100vh;
    text-align: center;
}

header {
    padding: 25px 10px;
    background: #111;
    border-bottom: 2px solid #b58b36;
}

h1 {
    color: #d4af37;
    letter-spacing: 3px;
    font-size: 32px;
}

.container {
    width: 95%;
    max-width: 1100px;
    margin: 25px auto;
}

button {
    background: linear-gradient(135deg, #c49a38, #80601d);
    color: #111;
    border: none;
    border-radius: 8px;
    padding: 12px 22px;
    margin: 8px;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
    transition: 0.3s;
}

button:hover {
    transform: scale(1.05);
    background: #e5c15c;
}

input {
    padding: 12px;
    border-radius: 8px;
    border: 1px solid #b58b36;
    background: #222;
    color: white;
    margin: 8px;
    width: 220px;
}

.game-table {
    width: 310px;
    height: 310px;
    border: 12px solid #795126;
    border-radius: 50%;
    background: radial-gradient(circle, #56351f, #1b100a);
    margin: 35px auto;
    box-shadow: 0 0 35px #000, 0 0 15px #b58b36;
    display: flex;
    align-items: center;
    justify-content: center;
}

.player {
    background: #202020;
    border: 1px solid #c49a38;
    border-radius: 10px;
    padding: 12px;
    margin: 8px;
    display: inline-block;
    min-width: 100px;
}

.player.dead {
    opacity: 0.4;
    border-color: #a22;
}

.role-card {
    background: linear-gradient(145deg, #292929, #101010);
    border: 2px solid #c49a38;
    border-radius: 14px;
    padding: 25px;
    margin: 20px auto;
    max-width: 280px;
    box-shadow: 0 5px 20px #000;
}

.hidden {
    display: none !important;
}

#status {
    color: #e5c15c;
    margin: 20px;
    font-size: 18px;
}

footer {
    padding: 20px;
    color: #888;
}
