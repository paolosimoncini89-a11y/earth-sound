
import {
  createEarthSound,
  startEarthSound,
  stopEarthSound
} from "./index";

import { testCello } from "./cello";
import { testViolin } from "./violin";
import { renderLibrary } from "./library";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) throw new Error("App non trovata");

app.innerHTML = `
  <main style="font-family:Arial;text-align:center;padding:40px 20px;background:#101b18;color:white;min-height:90vh">

    <h1>EARTH SOUND</h1>

    <p>La musica nasce dalla natura.</p>

    <button id="start" style="font-size:20px;padding:14px">
      ▶ Inizia
    </button>

    <button id="stop" style="font-size:20px;padding:14px" disabled>
      ■ Ferma
    </button>

    <p id="status">Pronto per iniziare</p>

    <hr style="margin:30px 0;opacity:0.3">

    <h2>Le mie passeggiate</h2>

    <div id="library"></div>

    <hr style="margin:30px 0;opacity:0.3">

    <button id="cello" style="font-size:16px;padding:12px">
      🎻 TEST VIOLONCELLO
    </button>

    <p id="cello-status"></p>

    <button id="violin" style="font-size:16px;padding:12px">
      🎻 TEST VIOLINO
    </button>

    <p id="violin-status"></p>

  </main>
`;

let engine: ReturnType<typeof createEarthSound> | null = null;

const startButton =
  document.querySelector<HTMLButtonElement>("#start")!;

const stopButton =
  document.querySelector<HTMLButtonElement>("#stop")!;

const celloButton =
  document.querySelector<HTMLButtonElement>("#cello")!;

const violinButton =
  document.querySelector<HTMLButtonElement>("#violin")!;

const status =
  document.querySelector<HTMLElement>("#status")!;

function setTestsDisabled(disabled: boolean) {
  celloButton.disabled = disabled;
  violinButton.disabled = disabled;
}

startButton.addEventListener("click", async () => {
  startButton.disabled = true;
  stopButton.disabled = true;
  setTestsDisabled(true);

  document.querySelectorAll("audio").forEach(player => {
    player.pause();
  });

  status.textContent = "Preparazione orchestra...";

  try {
    if (!engine) engine = createEarthSound();

    await startEarthSound(engine);

    stopButton.disabled = false;

  } catch (error) {
    status.textContent =
      "Errore audio: " + String(error);

    startButton.disabled = false;
    stopButton.disabled = true;
    setTestsDisabled(false);
  }
});

stopButton.addEventListener("click", async () => {
  startButton.disabled = true;
  stopButton.disabled = true;

  try {
    if (engine) {
      await stopEarthSound(engine);
    }

    await renderLibrary();

  } catch (error) {
    status.textContent =
      "Errore: " + String(error);

  } finally {
    startButton.disabled = false;
    setTestsDisabled(false);
  }
});

celloButton.addEventListener("click", async () => {
  const message =
    document.querySelector("#cello-status")!;

  startButton.disabled = true;
  setTestsDisabled(true);

  message.textContent =
    "Caricamento violoncello...";

  try {
    await testCello();

    message.textContent =
      "Violoncello caricato correttamente!";

  } catch (error) {
    message.textContent =
      "Errore: " + String(error);

  } finally {
    startButton.disabled = false;
    setTestsDisabled(false);
  }
});

violinButton.addEventListener("click", async () => {
  const message =
    document.querySelector("#violin-status")!;

  startButton.disabled = true;
  setTestsDisabled(true);

  message.textContent =
    "Caricamento violino...";

  try {
    await testViolin();

    message.textContent =
      "Violino caricato correttamente!";

  } catch (error) {
    message.textContent =
      "Errore: " + String(error);

  } finally {
    startButton.disabled = false;
    setTestsDisabled(false);
  }
});

renderLibrary();
