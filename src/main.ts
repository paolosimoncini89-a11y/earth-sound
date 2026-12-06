
import {
  createEarthSound,
  startEarthSound,
  stopEarthSound
} from "./index";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) throw new Error("App non trovata");

app.innerHTML = `
  <main style="font-family:Arial;text-align:center;padding:40px 20px;background:#101b18;color:white;min-height:80vh">
    <h1>EARTH SOUND</h1>
    <p>La musica nasce dalla natura.</p>
    <button id="start" style="font-size:20px;padding:14px">▶ Inizia</button>
    <button id="stop" style="font-size:20px;padding:14px">■ Ferma</button>
    <p id="status">Pronto per iniziare</p>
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
