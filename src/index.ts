
import { loadCello, playCello } from "./cello";
import { loadViolin, playViolin } from "./violin";
import { createComposer } from "./composer";
import { createRecorder } from "./recorder";

type SoundEngine = {
  audio: AudioContext;
  master: GainNode;
  output: DynamicsCompressorNode;
  samples: Map<number, AudioBuffer>;
  cello?: AudioBuffer;
  violin?: AudioBuffer;
  voices: Set<AudioBufferSourceNode>;
  timer?: ReturnType<typeof setTimeout>;
  stream?: MediaStream;
  input?: MediaStreamAudioSourceNode;
  recorder?: ReturnType<typeof createRecorder>;
  running: boolean;
  session: number;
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
    output: compressor,
    samples: new Map(),
    voices: new Set(),
    running: false,
    session: 0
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

  const session = ++engine.session;
  const composer = createComposer();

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
    engine.input = input;

    const analyser = engine.audio.createAnalyser();

    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.85;

    input.connect(analyser);

    const data = new Float32Array(analyser.fftSize);

    const frequencies = new Uint8Array(
      analyser.frequencyBinCount
    );

    const status = document.querySelector("#status");

    if (status) {
      status.textContent = "Caricamento orchestra...";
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

    let recordingWarning = "";

    try {
      engine.recorder = createRecorder(
        engine.audio,
        engine.output
      );
    } catch (error) {
      recordingWarning = " – Registrazione non disponibile";
      console.warn(error);
    }

    let nextCello = 0;
    let nextViolin = 0;

    function evolve() {
      if (!engine.running || session !== engine.session) return;

      analyser.getFloatTimeDomainData(data);
      analyser.getByteFrequencyData(frequencies);

      let sum = 0;

      for (const sample of data) {
        sum += sample * sample;
      }

      const intensity = Math.min(
        1,
        Math.sqrt(sum / data.length) * 20
      );
const micLevel = Math.round(intensity * 100);
      let total = 0;
      let weighted = 0;

      for (let i = 0; i < frequencies.length; i++) {
        total += frequencies[i];
        weighted += frequencies[i] * i;
      }
let bass = 0;
let mid = 0;
let treble = 0;

for (let i = 0; i < frequencies.length; i++) {
  const hz = i * engine.audio.sampleRate / analyser.fftSize;
  const power = frequencies[i];

  if (hz < 250) {
    bass += power;
  } else if (hz < 2000) {
    mid += power;
  } else {
    treble += power;
  }
}
      const brightness = total > 0
        ? Math.min(
            1,
            weighted / total / frequencies.length * 4
          )
        : 0;

      const music = composer.update(
        intensity,
        brightness
      );

      if (music.newChord) {
        music.chord.forEach((note, i) => {
          playPiano(engine, note, 0.22, i * 0.15);
        });
      }

      if (music.playMelody) {
        playPiano(
          engine,
          music.melody,
          music.pianoVolume
        );
      }

      if (
        music.playCello &&
        engine.cello &&
        engine.audio.currentTime >= nextCello
      ) {
        const voice = playCello(
          engine.audio,
          engine.master,
          engine.cello,
          Math.max(36, music.celloNote),
          music.celloVolume
        );

        trackVoice(engine, voice);

        nextCello = engine.audio.currentTime + 6;
      }

      if (
        music.playViolin &&
        engine.violin &&
        engine.audio.currentTime >= nextViolin
      ) {
        const voice = playViolin(
          engine.audio,
          engine.master,
          engine.violin,
          music.violinNote,
          music.violinVolume
        );

        trackVoice(engine, voice);

        nextViolin = engine.audio.currentTime + 7;
      }

      if (status) {
        status.textContent =
          "EARTH SOUND – " + music.atmosphere +
          (engine.recorder ? " – 🔴 REC" : recordingWarning);
      }
if (status) status.textContent += " – MIC: " + micLevel + "%";
      if (status) {
  status.textContent +=
    " | G: " + Math.round(bass / Math.max(1, total) * 100) +
    " | M: " + Math.round(mid / Math.max(1, total) * 100) +
    " | A: " + Math.round(treble / Math.max(1, total) * 100);
}
    }
      engine.timer = setTimeout(
        evolve,
        music.interval
      );
    }
evolve();
  } catch (error) {
    if (session === engine.session) {
      await stopEarthSound(engine);
      throw error;
    }
  }
}

async function stopEarthSound(engine: SoundEngine) {
  engine.running = false;

  const session = ++engine.session;

  if (engine.timer) clearTimeout(engine.timer);

  engine.stream?.getTracks().forEach(track => track.stop());
  engine.stream = undefined;

  engine.input?.disconnect();
  engine.input = undefined;

  for (const voice of engine.voices) {
    try {
      voice.stop();
    } catch {}
  }

  engine.voices.clear();

  const recorder = engine.recorder;
  engine.recorder = undefined;

  const status = document.querySelector("#status");

  try {
    if (recorder) {
      if (status) status.textContent = "Salvataggio composizione...";

      await recorder.stop();

      if (status && session === engine.session) {
        status.textContent = "💾 Composizione salvata!";
      }
    } else {
      if (status && session === engine.session) {
        status.textContent = "Musica fermata";
      }
    }

  } catch (error) {
    if (status && session === engine.session) {
      status.textContent = "Errore salvataggio: " + String(error);
    }

  } finally {
    if (session === engine.session) {
      await engine.audio.suspend();
    }
  }
}

export {
  createEarthSound,
  startEarthSound,
  stopEarthSound
};
