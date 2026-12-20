
const DB_NAME = "leaf-library";

document.body.innerHTML = `
<div style="background:#111713;color:white;min-height:100vh;padding:24px;font:16px system-ui">
  <h2 style="color:#72d6a0">Leaf — Storage Inspector</h2>
  <p id="status">Opening existing database...</p>
  <div id="results"></div>
</div>`;

const status = document.getElementById("status");
const results = document.getElementById("results");

function show(message) {
  results.innerHTML += `<p>${message}</p>`;
}

try {
  if (!indexedDB.databases) {
    status.textContent = "Database inspection is not supported by this browser.";
  } else {
    const databases = await indexedDB.databases();
    const found = databases.find(db => db.name === DB_NAME);

    if (!found) {
      status.textContent = "Database not found on this website.";
    } else {
      status.textContent = "Database found. Checking its contents...";

      const request = indexedDB.open(DB_NAME);

      request.onupgradeneeded = () => {
        request.transaction.abort();
      };

      request.onerror = () => {
        status.textContent = "Could not safely open the existing database.";
        show(request.error?.message || "Unknown error");
      };

      request.onsuccess = () => {
        const db = request.result;
        const stores = Array.from(db.objectStoreNames);

        show("<b>Database version:</b> " + db.version);
        show("<b>Stores:</b> " + (stores.join(", ") || "None"));

        if (!stores.includes("books")) {
          status.textContent = "Database opened, but no books store was found.";
          db.close();
          return;
        }

        const transaction = db.transaction("books", "readonly");
        const requestBooks = transaction.objectStore("books").getAll();

        requestBooks.onsuccess = () => {
          const books = requestBooks.result || [];

          status.textContent = "Inspection complete.";
          show("<b>Books in library:</b> " + books.length);

          books.forEach((book, index) => {
            show(
              (index + 1) + ". " +
              (book.name || "Unnamed PDF") +
              " — " +
              (book.size ? (book.size / 1024 / 1024).toFixed(2) + " MB" : "Size unknown")
            );
          });

          if (books.length === 0) {
            show("The books store is currently empty.");
          }
          db.close();
        };

        requestBooks.onerror = () => {
          status.textContent = "Could not read the books store.";
          show(requestBooks.error?.message || "Unknown error");
          db.close();
        };
      };
    }
  }
} catch (error) {
  status.textContent = "Inspection failed.";
  show(error.message);
}
