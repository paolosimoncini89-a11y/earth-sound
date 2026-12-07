
type SoundEngine = {
  audio: AudioContext;
  master: GainNode;
  timer?: ReturnType<typeof setTimeout>;
  stream?: MediaStream;
  analyser?: AnalyserNode;
  running: boolean;
  step: number;
};

function createEarthSound(): SoundEngine {
  const audio = new AudioContext();
  const master = audio.createGain();

  master.gain.value = 0.5;
  master.connect(audio.destination);

  return { audio, master, running: false, step: 0 };
}

function playNote(
  engine: SoundEngine,
  frequency: number,
  intensity: number
) {
  const { audio, master } = engine;
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  const now = audio.currentTime;

  oscillator.type = "triangle";
  oscillator.frequency.value = frequency;

  volume.gain.setValueAtTime(0.001, now);
  volume.gain.exponentialRampToValueAtTime(
    0.12 + intensity * 0.2,
    now + 0.2
  );
  volume.gain.exponentialRampToValueAtTime(
    0.001,
    now + 2.5
  );

  oscillator.connect(volume);
  volume.connect(master);

  oscillator.start(now);
  oscillator.stop(now + 2.5);
}

async function startEarthSound(engine: SoundEngine) {
  if (engine.running) return;

  engine.running = true;

  try {
    await engine.audio.resume();

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: false,
        autoGainControl: false
      }
    });

    if (!engine.running) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }

    engine.stream = stream;

    const source = engine.audio.createMediaStreamSource(stream);
    const analyser = engine.audio.createAnalyser();

    analyser.fftSize = 1024;
    source.connect(analyser);

    engine.analyser = analyser;

    const data = new Float32Array(analyser.fftSize);
    const scale = [220, 261.63, 293.66, 329.63, 392, 440];

    function evolve() {
      if (!engine.running) return;

      analyser.getFloatTimeDomainData(data);

      let sum = 0;

      for (const sample of data) {
        sum += sample * sample;
      }

      const intensity = Math.min(
        1,
        Math.sqrt(sum / data.length) * 8
      );

      const note = Math.floor(
        intensity * (scale.length - 1)
      );

      playNote(engine, scale[note], intensity);

      engine.step++;

      engine.timer = setTimeout(
        evolve,
        2200 - intensity * 1600
      );
    }

    evolve();

  } catch (error) {
    stopEarthSound(engine);
    throw error;
  }
}

function stopEarthSound(engine: SoundEngine) {
  engine.running = false;

  if (engine.timer) clearTimeout(engine.timer);

  engine.stream?.getTracks().forEach(track => track.stop());
  engine.stream = undefined;

  engine.audio.suspend();
}

export {
  createEarthSound,
  startEarthSound,
  stopEarthSound
};
