
(async function () {
  const DB_NAME = "leaf-library";

  document.body.innerHTML = `
    <div style="background:#111713;color:white;min-height:100vh;padding:24px;font:16px system-ui">
      <h2 style="color:#72d6a0">Leaf — Storage Inspector</h2>
      <p id="status">Checking existing library...</p>
      <div id="results"></div>
    </div>`;

  const status = document.getElementById("status");
  const results = document.getElementById("results");

  function show(message) {
    const p = document.createElement("p");
    p.textContent = message;
    results.appendChild(p);
  }

  try {
    if (!indexedDB.databases) {
      status.textContent = "Database inspection is not supported.";
      return;
    }

    const databases = await indexedDB.databases();
    const found = databases.find(db => db.name === DB_NAME);

    if (!found) {
      status.textContent = "Database not found on this website.";
      return;
    }

    show("Database version: " + found.version);

    const request = indexedDB.open(DB_NAME);

    request.onupgradeneeded = () => {
      request.transaction.abort();
    };

    request.onerror = () => {
      status.textContent = "Could not safely open database.";
    };

    request.onsuccess = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("books")) {
        status.textContent = "No books store found.";
        db.close();
        return;
      }

      const transaction = db.transaction("books", "readonly");
      const read = transaction.objectStore("books").getAll();

      read.onsuccess = () => {
        const books = read.result || [];
        status.textContent = "Inspection complete.";
        show("Books in library: " + books.length);

        books.forEach((book, i) => {
          show((i + 1) + ". " + (book.name || "Unnamed PDF") +
            " — " + (book.size || 0) + " bytes");
        });

        db.close();
      };

      read.onerror = () => {
        status.textContent = "Could not read books.";
        db.close();
      };
    };
  } catch (error) {
    status.textContent = "Error: " + error.message;
  }
})();
