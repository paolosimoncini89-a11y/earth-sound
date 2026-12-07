
type SoundEngine = {
  audio: AudioContext;
  master: GainNode;
  timer?: ReturnType<typeof setTimeout>;
  stream?: MediaStream;
  running: boolean;
  step: number;
  intensity: number;
  session: number;
};

function createEarthSound(): SoundEngine {
  const audio = new AudioContext();
  const master = audio.createGain();
  const compressor = audio.createDynamicsCompressor();

  master.gain.value = 0.65;
  master.connect(compressor);
  compressor.connect(audio.destination);

  return {
    audio,
    master,
    running: false,
    step: 0,
    intensity: 0,
    session: 0
  };
}

function playNote(
  engine: SoundEngine,
  frequency: number,
  strength: number,
  duration: number,
  type: OscillatorType
) {
  const { audio, master } = engine;
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  const now = audio.currentTime;

  oscillator.type = type;
  oscillator.frequency.value = frequency;

  volume.gain.setValueAtTime(0.001, now);

  volume.gain.exponentialRampToValueAtTime(
    Math.max(0.002, strength),
    now + duration * 0.2
  );

  volume.gain.exponentialRampToValueAtTime(
    0.001,
    now + duration
  );

  oscillator.connect(volume);
  volume.connect(master);

  oscillator.start(now);
  oscillator.stop(now + duration);

  oscillator.onended = () => {
    oscillator.disconnect();
    volume.disconnect();
  };
}

async function startEarthSound(engine: SoundEngine) {
  if (engine.running) return;

  engine.running = true;
  engine.step = 0;
  engine.intensity = 0;

  const session = ++engine.session;

  try {
    await engine.audio.resume();

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: false,
        autoGainControl: false
      }
    });

    if (!engine.running || session !== engine.session) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }

    engine.stream = stream;

    const source = engine.audio.createMediaStreamSource(stream);
    const analyser = engine.audio.createAnalyser();

    analyser.fftSize = 2048;
    source.connect(analyser);

    const data = new Float32Array(analyser.fftSize);

    const chords = [
      [130.81, 164.81, 196.00],
      [110.00, 130.81, 164.81],
      [87.31, 110.00, 130.81],
      [98.00, 123.47, 146.83]
    ];

    function evolve() {
      if (!engine.running || session !== engine.session) return;

      analyser.getFloatTimeDomainData(data);

      let sum = 0;

      for (const sample of data) {
        sum += sample * sample;
      }

      const level = Math.min(
        1,
        Math.sqrt(sum / data.length) * 20
      );

      engine.intensity =
        engine.intensity * 0.65 + level * 0.35;

      const energy = engine.intensity;

      const chord = chords[
        Math.floor(engine.step / 8) % chords.length
      ];

      if (engine.step % 8 === 0) {
        for (const frequency of chord) {
          playNote(
            engine,
            frequency,
            0.09,
            9,
            "sine"
          );
        }
      }

      const melody = [
        chord[0] * 2,
        chord[1] * 2,
        chord[2] * 2,
        chord[0] * 4
      ];

      const note = melody[
        Math.floor(Math.random() * melody.length)
      ];

      playNote(
        engine,
        note,
        0.12 + energy * 0.15,
        3,
        "triangle"
      );

      if (energy > 0.35) {
        playNote(
          engine,
          chord[0] / 2,
          0.1 + energy * 0.08,
          0.8,
          "sine"
        );
      }

      engine.step++;

      engine.timer = setTimeout(
        evolve,
        1500 - energy * 1150
      );
    }

    evolve();

  } catch (error) {
    if (session === engine.session) {
      stopEarthSound(engine);
      throw error;
    }
  }
}

function stopEarthSound(engine: SoundEngine) {
  engine.running = false;
  engine.session++;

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
