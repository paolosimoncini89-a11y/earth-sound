
export async function loadCello(audio: AudioContext) {
  const base =
    "https://nbrosowsky.github.io/tonejs-instruments/samples/cello/";

  const notes: [number, string][] = [
    [36, "C2"],
    [43, "G2"],
    [48, "C3"],
    [55, "G3"],
    [60, "C4"]
  ];

  const samples = new Map<number, AudioBuffer>();

  await Promise.all(notes.map(async ([midi, name]) => {
    const response = await fetch(base + name + ".mp3");

    if (!response.ok) {
      throw new Error("Campione violoncello: " + name);
    }

    const data = await response.arrayBuffer();
    const buffer = await audio.decodeAudioData(data);

    samples.set(midi, buffer);
  }));

  return samples;
}

export function playCello(
  audio: AudioContext,
  master: GainNode,
  samples: Map<number, AudioBuffer>,
  midi: number,
  strength = 0.15,
  duration = 5
) {
  let nearest = 48;
  let distance = Infinity;

  for (const key of samples.keys()) {
    const difference = Math.abs(key - midi);

    if (difference < distance) {
      nearest = key;
      distance = difference;
    }
  }

  const buffer = samples.get(nearest);
  if (!buffer) return;

  const source = audio.createBufferSource();
  const gain = audio.createGain();

  source.buffer = buffer;
  source.playbackRate.value =
    Math.pow(2, (midi - nearest) / 12);

  const now = audio.currentTime;

  gain.gain.setValueAtTime(0.001, now);

  gain.gain.linearRampToValueAtTime(
    strength,
    now + 0.8
  );

  gain.gain.setTargetAtTime(
    0.001,
    now + duration * 0.6,
    0.7
  );

  source.connect(gain);
  gain.connect(master);

  source.onended = () => {
    source.disconnect();
    gain.disconnect();
  };

  source.start(now);
  source.stop(now + duration);

  return source;
}

