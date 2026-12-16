import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const waveEl = document.getElementById("hud-wave");
const goldEl = document.getElementById("hud-gold");
const riftEl = document.getElementById("hud-rift");
const restartBtn = document.getElementById("btn-restart");

// Callback que actualiza los elementos HTML cuando cambia el estado del juego
const game = new Game(canvas, ({ wave, gold, riftHp }) => {
  waveEl.textContent = wave;
  goldEl.textContent = gold;
  riftEl.textContent = riftHp;
});

// Convertir coordenadas del clic en pantalla a coordenadas internas del canvas
canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const mouseX = event.clientX - rect.left;
  const mouseY = event.clientY - rect.top;
  game.handleCanvasClick(mouseX, mouseY);
});

restartBtn.addEventListener("click", () => {
  game.sound.unlock();
  game.reset();
});

// Bucle principal de animación a ~60 FPS usando deltaTime en segundos
let lastTime = performance.now();

function gameLoop(now) {
  const rawDt = (now - lastTime) / 1000;
  lastTime = now;

  // Limita dt a 0.05s para evitar saltos bruscos si cambias de pestaña
  const dt = Math.min(rawDt, 0.05);

  game.update(dt);
  game.draw();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);