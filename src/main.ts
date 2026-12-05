const app = document.querySelector<HTMLDivElement>("#app");

if (!app) throw new Error("App non trovata");

app.innerHTML = `
  <main style="font-family:Arial;text-align:center;padding:40px 20px;background:#101b18;color:white;min-height:80vh">
    <h1>EARTH SOUND</h1>
    <p>Test audio</p>
    <button id="test" style="font-size:22px;padding:15px">🔊 PROVA SUONO</button>
    <p id="status">Pronto</p>
  </main>
`;

document.querySelector("#test")?.addEventListener("click", async () => {
  const status = document.querySelector("#status");

  try {
    const audio = new AudioContext();
    await audio.resume();

    const oscillator = audio.createOscillator();
    const volume = audio.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 440;
    volume.gain.value = 0.5;

    oscillator.connect(volume);
    volume.connect(audio.destination);

    oscillator.start();
    oscillator.stop(audio.currentTime + 2);

    if (status) status.textContent = "Test audio eseguito";

    oscillator.onended = () => audio.close();
  } catch (error) {
    if (status) status.textContent = "Errore: " + String(error);
  }
});
