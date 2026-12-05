import { createGame } from "./game.js";

const hud = {
  shift: document.querySelector("#shift"),
  collected: document.querySelector("#collected"),
  clean: document.querySelector("#clean"),
  misses: document.querySelector("#misses"),
  through: document.querySelector("#through"),
  boardKind: document.querySelector("#board-kind"),
  boardFee: document.querySelector("#board-fee"),
  handAmount: document.querySelector("#hand-amount"),
  line: document.querySelector("#line"),
  prompt: document.querySelector("#prompt"),
  toast: document.querySelector("#toast"),
  take: document.querySelector("#take"),
  accept: document.querySelector("#accept"),
  change: document.querySelector("#change"),
  back: document.querySelector("#back"),
  start: document.querySelector("#start"),
};

async function openShift() {
  const canvas = document.querySelector("#view");
  const game = await createGame(canvas, hud);
  document.querySelector("#begin").addEventListener("click", () => game.start());
  hud.take.addEventListener("click", () => game.take());
  hud.accept.addEventListener("click", () => game.choose("accept"));
  hud.change.addEventListener("click", () => game.choose("change"));
  hud.back.addEventListener("click", () => game.choose("return"));
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === "e") game.take();
    if (key === "a") game.choose("accept");
    if (key === "c") game.choose("change");
    if (key === "r") game.choose("return");
  });
  canvas.addEventListener("click", () => game.take());

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    game.frame(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

openShift();
