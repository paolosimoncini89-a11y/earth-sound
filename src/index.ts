type SoundEngine = {
  audio: AudioContext;
  master: GainNode;
  timer?: ReturnType<typeof setInterval>;
  step: number;
};

function createEarthSound(): SoundEngine {
  const audio = new AudioContext();
  const master = audio.createGain();

  master.gain.value = 0.7;
  master.connect(audio.destination);

  return { audio, master, step: 0 };
}

function playNote(engine: SoundEngine, frequency: number) {
  const { audio, master } = engine;

  const oscillator = audio.createOscillator();
  const volume = audio.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.value = frequency;

  const now = audio.currentTime;

  volume.gain.setValueAtTime(0.001, now);
  volume.gain.exponentialRampToValueAtTime(0.3, now + 0.15);
  volume.gain.exponentialRampToValueAtTime(0.001, now + 3);

  oscillator.connect(volume);
  volume.connect(master);

  oscillator.start(now);
  oscillator.stop(now + 3);
}

async function startEarthSound(engine: SoundEngine) {
  await engine.audio.resume();

  if (engine.timer) clearInterval(engine.timer);

  const scale = [220, 261.63, 293.66, 329.63, 392, 440];

  playNote(engine, scale[0]);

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
