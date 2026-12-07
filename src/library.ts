
import { getWalks } from "./recorder";

async function deleteWalk(id: string): Promise<void> {
  const db = await new Promise<IDBDatabase>(
    (resolve, reject) => {
      const request = indexedDB.open(
        "EarthSoundLibrary",
        1
      );

      request.onupgradeneeded = () => {
        const database = request.result;

        if (!database.objectStoreNames.contains("walks")) {
          database.createObjectStore("walks", {
            keyPath: "id"
          });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }
  );

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(
        "walks",
        "readwrite"
      );

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);

      transaction.objectStore("walks").delete(id);
    });
  } finally {
    db.close();
  }
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

let activeUrls: string[] = [];

export async function renderLibrary() {
  const container = document.querySelector("#library");

  if (!container) return;

  activeUrls.forEach(url => URL.revokeObjectURL(url));
  activeUrls = [];

  container.innerHTML = "<p>Caricamento passeggiate...</p>";

  try {
    const walks = await getWalks();

    container.innerHTML = "";

    if (walks.length === 0) {
      container.textContent =
        "Non hai ancora passeggiate registrate.";
      return;
    }

    walks.forEach((walk, index) => {
      const item = document.createElement("article");

      item.style.cssText = `
        background:#20352e;
        border-radius:15px;
        padding:18px;
        margin:15px 0;
        text-align:left;
      `;

      const title = document.createElement("h3");

      title.textContent =
        "Passeggiata " +
        String(walks.length - index).padStart(3, "0");

      const date = document.createElement("p");

      date.textContent =
        new Date(walk.date).toLocaleString("it-IT") +
        " · " +
        formatDuration(walk.duration);

      const url = URL.createObjectURL(walk.audio);

      activeUrls.push(url);

      const player = document.createElement("audio");

      player.controls = true;
      player.preload = "none";
      player.src = url;
      player.style.width = "100%";

      const exportButton = document.createElement("button");

      exportButton.textContent = "Esporta";
      exportButton.style.cssText =
        "padding:10px;margin:12px 8px 0 0";

      exportButton.onclick = async () => {
        const extension =
          walk.audio.type.includes("mp4") ? "m4a" :
          walk.audio.type.includes("webm") ? "webm" :
          "audio";

        const filename =
          "EARTH-SOUND-" +
          walk.date.replace(/[:.]/g, "-") +
          "." + extension;

        const file = new File(
          [walk.audio],
          filename,
          { type: walk.audio.type }
        );

        try {
          if (
            navigator.share &&
            navigator.canShare?.({ files: [file] })
          ) {
            await navigator.share({
              files: [file],
              title: "EARTH SOUND"
            });
          } else {
            const link = document.createElement("a");

            link.href = url;
            link.download = filename;

            document.body.appendChild(link);
            link.click();
            link.remove();
          }
        } catch (error) {
          if (
            !(error instanceof DOMException &&
              error.name === "AbortError")
          ) {
            alert("Esportazione non riuscita.");
          }
        }
      };

      const deleteButton = document.createElement("button");

      deleteButton.textContent = "Elimina";
      deleteButton.style.cssText =
        "padding:10px;margin-top:12px";

      deleteButton.onclick = async () => {
        if (!confirm("Eliminare questa composizione?")) {
          return;
        }

        try {
          player.pause();
          await deleteWalk(walk.id);
          await renderLibrary();
        } catch (error) {
          alert("Impossibile eliminare la composizione.");
        }
      };

      item.append(
        title,
        date,
        player,
        exportButton,
        deleteButton
      );

      container.appendChild(item);
    });

  } catch (error) {
    container.textContent =
      "Errore caricamento libreria: " + String(error);
  }
}

