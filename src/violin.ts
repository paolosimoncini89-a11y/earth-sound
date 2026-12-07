
const violinUrl =
  "https://raw.githubusercontent.com/nbrosowsky/tonejs-instruments/master/samples/violin/A4.mp3";

export async function loadViolin(
  audio: AudioContext
): Promise<AudioBuffer> {
  const response = await fetch(violinUrl);

  if (!response.ok) {
    throw new Error("Errore violino: " + response.status);
  }

  const data = await response.arrayBuffer();
  return audio.decodeAudioData(data);
}

export function playViolin(
  audio: AudioContext,
  master: GainNode,
  buffer: AudioBuffer,
  midi: number,
  strength = 0.15
) {
  const source = audio.createBufferSource();
  const gain = audio.createGain();

  source.buffer = buffer;
  source.playbackRate.value =
    Math.pow(2, (midi - 69) / 12);

  const now = audio.currentTime;

  const duration = Math.min(
    5,
    buffer.duration / source.playbackRate.value
  );

  gain.gain.setValueAtTime(0.001, now);

  gain.gain.linearRampToValueAtTime(
    strength,
    now + duration * 0.25
  );

  gain.gain.linearRampToValueAtTime(
    strength * 0.8,
    now + duration * 0.65
  );

  gain.gain.linearRampToValueAtTime(
    0.001,
    now + duration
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

export async function testViolin() {
  const audio = new AudioContext();

  try {
    await audio.resume();

    const buffer = await loadViolin(audio);
    const master = audio.createGain();

    master.gain.value = 0.8;
    master.connect(audio.destination);

    const source = playViolin(
      audio,
      master,
      buffer,
      69,
      0.6
    );

    await new Promise<void>(resolve => {
      source.addEventListener(
        "ended",
        () => resolve(),
        { once: true }
      );
    });

  } finally {
    await audio.close();
  }
}

