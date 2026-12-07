
export async function testCello() {
  const audio = new AudioContext();

  await audio.resume();

  const url =
    "https://raw.githubusercontent.com/nbrosowsky/tonejs-instruments/master/samples/cello/A2.mp3";

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      "Errore download: " + response.status
    );
  }

  const data = await response.arrayBuffer();
  const buffer = await audio.decodeAudioData(data);

  const source = audio.createBufferSource();
  const gain = audio.createGain();

  source.buffer = buffer;
  gain.gain.value = 0.6;

  source.connect(gain);
  gain.connect(audio.destination);

  source.start();

  source.onended = () => {
    audio.close();
  };
}
