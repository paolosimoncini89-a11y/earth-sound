
export type SavedWalk = {
  id: string;
  date: string;
  duration: number;
  audio: Blob;
};

function openLibrary(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(
      "EarthSoundLibrary",
      1
    );

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("walks")) {
        db.createObjectStore("walks", {
          keyPath: "id"
        });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

export async function saveWalk(
  walk: SavedWalk
): Promise<void> {
  const db = await openLibrary();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(
        "walks",
        "readwrite"
      );

      transaction.oncomplete = () => resolve();

      transaction.onerror = () => {
        reject(transaction.error);
      };

      transaction.onabort = () => {
        reject(transaction.error);
      };

      transaction.objectStore("walks").put(walk);
    });
  } finally {
    db.close();
  }
}

export async function getWalks(): Promise<SavedWalk[]> {
  const db = await openLibrary();

  try {
    return await new Promise<SavedWalk[]>(
      (resolve, reject) => {
        const transaction = db.transaction(
          "walks",
          "readonly"
        );

        const request = transaction
          .objectStore("walks")
          .getAll();

        request.onsuccess = () => {
          const walks = request.result as SavedWalk[];

          walks.sort((a, b) =>
            b.date.localeCompare(a.date)
          );

          resolve(walks);
        };

        request.onerror = () => {
          reject(request.error);
        };
      }
    );
  } finally {
    db.close();
  }
}

export function createRecorder(
  audio: AudioContext,
  output: AudioNode
) {
  if (typeof MediaRecorder === "undefined") {
    throw new Error(
      "Registrazione non supportata"
    );
  }

  const destination =
    audio.createMediaStreamDestination();

  const formats = [
    "audio/mp4",
    "audio/webm;codecs=opus",
    "audio/webm"
  ];

  const mimeType = formats.find(format =>
    MediaRecorder.isTypeSupported(format)
  );

  const recorder = new MediaRecorder(
    destination.stream,
    mimeType ? { mimeType } : undefined
  );

  const chunks: Blob[] = [];

  const started = Date.now();

  let duration = 0;
  let disconnected = false;

  function disconnect() {
    if (disconnected) return;

    disconnected = true;

    output.disconnect(destination);

    destination.stream.getTracks()
      .forEach(track => track.stop());
  }

  recorder.ondataavailable = event => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  const finished = new Promise<SavedWalk>(
    (resolve, reject) => {
      recorder.onerror = () => {
        disconnect();

        reject(
          new Error("Errore registrazione")
        );
      };

      recorder.onstop = async () => {
        disconnect();

        try {
          const blob = new Blob(chunks, {
            type: recorder.mimeType ||
              chunks[0]?.type ||
              ""
          });

          if (blob.size === 0) {
            throw new Error(
              "Registrazione vuota"
            );
          }

          const walk: SavedWalk = {
            id: crypto.randomUUID(),
            date: new Date(started).toISOString(),
            duration,
            audio: blob
          };

          await saveWalk(walk);

          resolve(walk);

        } catch (error) {
          reject(error);
        }
      };
    }
  );

  finished.catch(() => {});

  output.connect(destination);

  try {
    recorder.start(1000);
  } catch (error) {
    disconnect();
    throw error;
  }

  function stop(): Promise<SavedWalk> {
    if (recorder.state !== "inactive") {
      duration = Math.round(
        (Date.now() - started) / 1000
      );

      recorder.stop();
    }

    return finished;
  }

  return { stop };
}

