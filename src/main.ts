
import {
  createEarthSound,
  startEarthSound,
  stopEarthSound
} from "./index";

import { testCello } from "./cello";
import { testViolin } from "./violin";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) throw new Error("App non trovata");

app.innerHTML = `
  <main style="font-family:Arial;text-align:center;padding:40px 20px;background:#101b18;color:white;min-height:80vh">
    <h1>EARTH SOUND</h1>
    <p>La musica nasce dalla natura.</p>

    <button id="start" style="font-size:20px;padding:14px">
      ▶ Inizia
    </button>

    <button id="stop" style="font-size:20px;padding:14px">
      ■ Ferma
    </button>

    <p id="status">Pronto per iniziare</p>

    <button id="cello" style="font-size:18px;padding:14px;margin-top:30px">
      🎻 TEST VIOLONCELLO
    </button>

    <p id="cello-status"></p>

    <button id="violin" style="font-size:18px;padding:14px;margin-top:15px">
      🎻 TEST VIOLINO
    </button>

    <p id="violin-status"></p>
  </main>
`;

let engine: ReturnType<typeof createEarthSound> | null = null;

document.querySelector("#start")?.addEventListener("click", async () => {
  try {
    if (!engine) engine = createEarthSound();

    await startEarthSound(engine);

    const status = document.querySelector("#status");

    if (status) status.textContent = "EARTH SOUND attivo";

  } catch (error) {
    const status = document.querySelector("#status");

    if (status) status.textContent = "Errore audio: " + String(error);
  }
});

document.querySelector("#stop")?.addEventListener("click", () => {
  if (engine) stopEarthSound(engine);

  const status = document.querySelector("#status");

  if (status) status.textContent = "Musica fermata";
});

document.querySelector("#cello")?.addEventListener("click", async () => {
  const status = document.querySelector("#cello-status");
  const button = document.querySelector<HTMLButtonElement>("#cello");

  if (button) button.disabled = true;

  if (status) status.textContent = "Caricamento violoncello...";

  try {
    await testCello();

    if (status) status.textContent = "Violoncello caricato correttamente!";

  } catch (error) {
    if (status) status.textContent = "Errore: " + String(error);

  } finally {
    if (button) button.disabled = false;
  }
});

document.querySelector("#violin")?.addEventListener("click", async () => {
  const status = document.querySelector("#violin-status");
  const button = document.querySelector<HTMLButtonElement>("#violin");

  if (button) button.disabled = true;

  if (status) status.textContent = "Caricamento violino...";

  try {
    await testViolin();

    if (status) status.textContent = "Violino caricato correttamente!";

  } catch (error) {
    if (status) status.textContent = "Errore: " + String(error);

  } finally {
    if (button) button.disabled = false;
  }
});
