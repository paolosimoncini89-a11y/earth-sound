
export type Atmosphere =
  "contemplativa" |
  "dinamica" |
  "intensa";

const harmonies: Record<Atmosphere, number[][]> = {
  contemplativa: [
    [48, 55, 59, 64],
    [45, 52, 55, 60],
    [41, 48, 52, 57],
    [43, 50, 55, 62],
    [50, 57, 60, 65],
    [40, 47, 55, 62]
  ],

  dinamica: [
    [48, 55, 60, 64],
    [43, 50, 55, 59],
    [45, 52, 60, 64],
    [41, 48, 57, 60],
    [50, 57, 60, 65],
    [43, 53, 59, 62]
  ],

  intensa: [
    [45, 52, 57, 60],
    [41, 48, 53, 57],
    [48, 55, 60, 64],
    [43, 50, 55, 62],
    [50, 57, 62, 65],
    [40, 47, 56, 62]
  ]
};

function choose<T>(items: T[]): T {
  return items[
    Math.floor(Math.random() * items.length)
  ];
}

export function createComposer() {
  let atmosphere: Atmosphere = "contemplativa";

  let energy = 0;
  let brightness = 0;
  let step = 0;

  let chord = harmonies.contemplativa[0];
  let lastMelody = 64;

  function update(
    intensity: number,
    spectralBrightness = 0
  ) {
    energy = energy * 0.65 +
      Math.max(0, Math.min(1, intensity)) * 0.35;

    brightness = brightness * 0.95 +
      Math.max(0, Math.min(1, spectralBrightness)) * 0.05;

    if (atmosphere === "contemplativa") {
      if (energy > 0.35) {
        atmosphere = "dinamica";
      }
    } else if (atmosphere === "dinamica") {
      if (energy > 0.50) {
        atmosphere = "intensa";
      } else if (energy < 0.22) {
        atmosphere = "contemplativa";
      }
    } else {
      if (energy < 0.35) {
        atmosphere = "dinamica";
      }
    }

    const phraseLength =
      atmosphere === "contemplativa" ? 12 :
      atmosphere === "dinamica" ? 8 : 6;

    const newChord = step % phraseLength === 0;

    if (newChord) {
      const available = harmonies[atmosphere]
        .filter(item => item !== chord);

      chord = choose(available);
    }

    const melodyNotes = [
      chord[1] + 12,
      chord[2] + 12,
      chord[3],
      chord[3] + 12
    ];

    const nearby = melodyNotes.filter(
      note => Math.abs(note - lastMelody) <= 7
    );

    const melody = choose(
      nearby.length > 0 ? nearby : melodyNotes
    );

    lastMelody = melody;

    const pauseProbability =
      atmosphere === "contemplativa" ? 0.32 :
      atmosphere === "dinamica" ? 0.18 : 0.08;

    const playMelody =
      Math.random() > pauseProbability;

    const playCello =
      newChord && Math.random() < 0.85;

    const playViolin =
      step % phraseLength ===
      Math.floor(phraseLength / 2) &&
      Math.random() < 0.7 + brightness * 0.2;

    const celloNote = chord[0] - 12;

    const violinNote = choose([
      chord[1] + 12,
      chord[2] + 12,
      chord[3] + 12
    ]);

    const interval =
      atmosphere === "contemplativa" ? 1800 :
      atmosphere === "dinamica" ? 1100 : 650;

    step++;

    return {
      atmosphere,
      energy,
      brightness,
      chord: [...chord],
      newChord,
      melody,
      playMelody,
      playCello,
      playViolin,
      celloNote,
      violinNote,
      interval: interval + Math.random() * 200,
      pianoVolume: 0.18 + energy * 0.20,
      celloVolume: 0.24 + energy * 0.10,
      violinVolume: 0.20 + energy * 0.08
    };
  }

  return { update };
}

