
const celloUrl =
  "https://raw.githubusercontent.com/nbrosowsky/tonejs-instruments/master/samples/cello/A2.mp3";

export async function loadCello(
  audio: AudioContext
): Promise<AudioBuffer> {
  const response = await fetch(celloUrl);

  if (!response.ok) {
    throw new Error(
      "Errore violoncello: " + response.status
    );
  }

  const data = await response.arrayBuffer();

  return audio.decodeAudioData(data);
}

export function playCello(
  audio: AudioContext,
  master: GainNode,
  buffer: AudioBuffer,
  midi: number,
  strength = 0.18
) {
  const source = audio.createBufferSource();
  const gain = audio.createGain();

  source.buffer = buffer;

  source.playbackRate.value =
    Math.pow(2, (midi - 45) / 12);

  const now = audio.currentTime;

  const duration = Math.min(
    5,
    buffer.duration / source.playbackRate.value
  );

  gain.gain.setValueAtTime(0.001, now);

  gain.gain.linearRampToValueAtTime(
    strength,
    now + duration * 0.2
  );

  gain.gain.linearRampToValueAtTime(
    strength * 0.8,
    now + duration * 0.6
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

export async function testCello() {
  const audio = new AudioContext();

  try {
    await audio.resume();

    const buffer = await loadCello(audio);

    const master = audio.createGain();
    master.gain.value = 0.8;
    master.connect(audio.destination);

    const source = playCello(
      audio,
      master,
      buffer,
      45,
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
