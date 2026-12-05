type SoundEngine = {
  audio: AudioContext;
  master: GainNode;
  timer?: ReturnType<typeof setInterval>;
  step: number;
};

function createEarthSound(): SoundEngine {
  const audio = new AudioContext();
  const master = audio.createGain();

  master.gain.value = 0.18;
  master.connect(audio.destination);

  return { audio, master, step: 0 };
}

function playNote(engine: SoundEngine, frequency: number) {
  const { audio, master } = engine;

  const oscillator = audio.createOscillator();
  const volume = audio.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = frequency;

  volume.gain.setValueAtTime(0.0001, audio.currentTime);
  volume.gain.exponentialRampToValueAtTime(
    0.12,
    audio.currentTime + 0.5
  );
  volume.gain.exponentialRampToValueAtTime(
    0.0001,
    audio.currentTime + 4
  );

  oscillator.connect(volume);
  volume.connect(master);

  oscillator.start();
  oscillator.stop(audio.currentTime + 4);
}

async function startEarthSound(engine: SoundEngine) {
  await engine.audio.resume();

  const scale = [110, 130.81, 146.83, 164.81, 196, 220];

  engine.timer = setInterval(() => {
    const note = scale[Math.floor(Math.random() * scale.length)];
    playNote(engine, note);
    engine.step++;
  }, 1800);
}

function stopEarthSound(engine: SoundEngine) {
  if (engine.timer) clearInterval(engine.timer);
  engine.audio.suspend();
}

export { createEarthSound, startEarthSound, stopEarthSound };
