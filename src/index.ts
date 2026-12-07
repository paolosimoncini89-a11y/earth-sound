
import { loadCello, playCello } from "./cello";
import { loadViolin, playViolin } from "./violin";

type SoundEngine = {
  audio: AudioContext;
  master: GainNode;
  samples: Map<number, AudioBuffer>;
  cello?: AudioBuffer;
  violin?: AudioBuffer;
  voices: Set<AudioBufferSourceNode>;
  timer?: ReturnType<typeof setTimeout>;
  stream?: MediaStream;
  running: boolean;
  session: number;
  step: number;
  intensity: number;
};

function createEarthSound(): SoundEngine {
  const audio = new AudioContext();
  const master = audio.createGain();
  const compressor = audio.createDynamicsCompressor();

  master.gain.value = 0.65;
  master.connect(compressor);
  compressor.connect(audio.destination);

  const credits = document.createElement("small");
  credits.style.display = "block";
  credits.style.padding = "15px";
  credits.innerHTML = `
    Piano: Alexander Holm – Salamander Grand Piano.
    Violoncello: flcellogrl – Freesound.
    <a href="https://creativecommons.org/licenses/by/3.0/">
    CC BY 3.0</a>.
    <a href="https://github.com/Tonejs/audio/tree/master/salamander">
    Piano</a> |
    <a href="https://github.com/nbrosowsky/tonejs-instruments">
    Campioni archi e crediti</a>.
    Campioni modificati in altezza e dinamica.
  `;

  document.querySelector("main")?.appendChild(credits);

  return {
    audio,
    master,
    samples: new Map(),
    voices: new Set(),
    running: false,
    session: 0,
    step: 0,
    intensity: 0
  };
}

async function loadPiano(engine: SoundEngine) {
  const base = "https://tonejs.github.io/audio/salamander/";

  const notes: [number, string][] = [
    [36, "C2"],
    [45, "A2"],
    [48, "C3"],
    [51, "Ds3"],
    [54, "Fs3"],
    [57, "A3"],
    [60, "C4"],
    [63, "Ds4"],
    [66, "Fs4"],
    [69, "A4"],
    [72, "C5"],
    [75, "Ds5"],
    [78, "Fs5"]
  ];

  await Promise.all(notes.map(async ([midi, name]) => {
    if (engine.samples.has(midi)) return;

    const response = await fetch(base + name + ".mp3");

    if (!response.ok) {
      throw new Error("Campione piano: " + name);
    }

    const data = await response.arrayBuffer();
    const buffer = await engine.audio.decodeAudioData(data);

    engine.samples.set(midi, buffer);
  }));
}

function trackVoice(
  engine: SoundEngine,
  source: AudioBufferSourceNode
) {
  engine.voices.add(source);

  source.addEventListener("ended", () => {
    engine.voices.delete(source);
  }, { once: true });
}

function playPiano(
  engine: SoundEngine,
  midi: number,
  strength: number,
  delay = 0
) {
  let nearest = 60;
  let distance = Infinity;

  for (const key of engine.samples.keys()) {
    const difference = Math.abs(key - midi);

    if (difference < distance) {
      nearest = key;
      distance = difference;
    }
  }

  const buffer = engine.samples.get(nearest);

  if (!buffer) return;

  const source = engine.audio.createBufferSource();
  const gain = engine.audio.createGain();

  source.buffer = buffer;
  source.playbackRate.value =
    Math.pow(2, (midi - nearest) / 12);

  const now = engine.audio.currentTime + delay;

  gain.gain.setValueAtTime(strength, now);
  gain.gain.setTargetAtTime(0.001, now + 3, 1);

  source.connect(gain);
  gain.connect(engine.master);

  trackVoice(engine, source);

  source.onended = () => {
    source.disconnect();
    gain.disconnect();
  };

  source.start(now);
  source.stop(now + 7);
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

    const input = engine.audio.createMediaStreamSource(stream);
    const analyser = engine.audio.createAnalyser();

    analyser.fftSize = 2048;
    input.connect(analyser);

    const data = new Float32Array(analyser.fftSize);

    const status = document.querySelector("#status");

    if (status) {
      status.textContent = "Caricamento strumenti...";
    }

    await loadPiano(engine);

    if (!engine.running || session !== engine.session) return;

    if (!engine.cello) {
      loadCello(engine.audio)
        .then(buffer => {
          engine.cello = buffer;
        })
        .catch(error => {
          console.warn("Violoncello non disponibile", error);
        });
    }

    if (!engine.violin) {
      loadViolin(engine.audio)
        .then(buffer => {
          engine.violin = buffer;
        })
        .catch(error => {
          console.warn("Violino non disponibile", error);
        });
    }

    const chords = [
      [48, 55, 59, 64],
      [45, 52, 55, 60],
      [41, 48, 52, 57],
      [43, 50, 57, 59]
    ];

    const celloNotes = [43, 45, 41, 43];

    const violinNotes = [
      [67, 71, 76],
      [69, 72, 76],
      [65, 69, 72],
      [67, 71, 74]
    ];

    let nextCello = 0;
    let nextViolin = 0;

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
        engine.intensity * 0.8 + level * 0.2;

      const energy = engine.intensity;

      const position =
        Math.floor(engine.step / 8) % chords.length;

      const chord = chords[position];

      if (engine.step % 8 === 0) {
        chord.forEach((note, i) => {
          playPiano(engine, note, 0.22, i * 0.12);
        });
      }

      const melody = [
        chord[1] + 12,
        chord[2] + 12,
        chord[3],
        chord[3] + 12
      ];

      const note =
        melody[Math.floor(Math.random() * melody.length)];

      playPiano(engine, note, 0.18 + energy * 0.25);

      if (
        engine.cello &&
        engine.step % 8 === 0 &&
        engine.audio.currentTime >= nextCello &&
        Math.random() < 0.65 + energy * 0.3
      ) {
        const voice = playCello(
          engine.audio,
          engine.master,
          engine.cello,
          celloNotes[position],
          0.24 + energy * 0.12
        );

        trackVoice(engine, voice);

        nextCello = engine.audio.currentTime + 6;
      }

      if (
        engine.violin &&
        engine.step % 8 === 4 &&
        engine.audio.currentTime >= nextViolin &&
        Math.random() < 0.8
      ) {
        const notes = violinNotes[position];

        const violinNote =
          notes[Math.floor(Math.random() * notes.length)];

        const voice = playViolin(
          engine.audio,
          engine.master,
          engine.violin,
          violinNote,
          0.20 + energy * 0.08
        );

        trackVoice(engine, voice);

        nextViolin = engine.audio.currentTime + 7;
      }

      if (energy > 0.4 && engine.step % 2 === 0) {
        playPiano(engine, chord[0] - 12, 0.25);
      }

      engine.step++;

      engine.timer = setTimeout(
        evolve,
        1600 - energy * 1100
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

  for (const voice of engine.voices) {
    try {
      voice.stop();
    } catch {}
  }

  engine.voices.clear();
  engine.audio.suspend();
}

export {
  createEarthSound,
  startEarthSound,
  stopEarthSound
};
