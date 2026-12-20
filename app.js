const DB_NAME = "leaf-library";
const BOOK_STORE = "books";

document.body.innerHTML = `
  <div id="leaf-check" style="
    background:#111713;color:white;min-height:100vh;
    padding:25px;font:16px system-ui;box-sizing:border-box">
    <h1 style="color:#72d6a0">Leaf Storage Check</h1>
    <p id="status">Checking your existing library...</p>
    <div id="results"></div>
  </div>
`;

function show(lines) {
  const box = document.getElementById("results");
  box.innerHTML = "";
  lines.forEach(line => {
    const p = document.createElement("p");
    p.textContent = line;
    box.appendChild(p);
  });
}

async function checkLibrary() {
  try {
    if (!indexedDB.databases) {
      show([
        "This browser cannot safely list databases.",
        "No database was opened or changed."
      ]);
      return;
    }

    const databases = await indexedDB.databases();

    show([
      "Current website: " + location.origin,
      "Databases found:"
    ]);

    databases.forEach(db => {
      const p = document.createElement("p");
      p.textContent = db.name + " (version " + db.version + ")";
      document.getElementById("results").appendChild(p);
    });

    const existing = databases.find(
      db => db.name === DB_NAME
    );

    if (!existing) {
      show([
        "Current website: " + location.origin,
        "RESULT: leaf-library was not found.",
        "No database was created or changed."
      ]);
      return;
    }

    const request = indexedDB.open(DB_NAME);

    request.onupgradeneeded = () => {
      request.transaction.abort();
      show(["Unexpected database upgrade request. Stopped to protect your data."]);
    };

    request.onerror = () => {
      show(["Could not open existing database: " + request.error]);
    };

    request.onsuccess = async () => {
      const db = request.result;

      try {
        const stores = Array.from(db.objectStoreNames);

        if (!stores.includes(BOOK_STORE)) {
          show([
            "Database found!",
            "But it has no books store.",
            "Stores: " + stores.join(", ")
          ]);
          db.close();
          return;
        }

        const transaction = db.transaction(
          BOOK_STORE, "readonly"
        );

        const getRequest = transaction
          .objectStore(BOOK_STORE).getAll();

        getRequest.onsuccess = () => {
          const books = getRequest.result || [];

          const lines = [
            "RESULT: Existing database found!",
            "Website: " + location.origin,
            "Stores: " + stores.join(", "),
            "PDF records found: " + books.length
          ];

          books.forEach((book, index) => {
            lines.push(
              (index + 1) + ". " + book.name +
              " (" + ((book.size || 0) / 1048576).toFixed(2) + " MB)"
            );
          });

          lines.push("This was a read-only check.");
          show(lines);
          db.close();
        };

        getRequest.onerror = () => {
          show(["Could not read the books store."]);
          db.close();
        };

      } catch (error) {
        show(["Reading error: " + error.message]);
        db.close();
      }
    };

  } catch (error) {
    show([
      "Diagnostic error: " + error.message,
      "No intentional deletion or modification was performed."
    ]);
  }
}

checkLibrary();
