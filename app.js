const DB_NAME = "leaf-library";
const STORE = "books";
let db;
const grid = document.getElementById("bookGrid");
const empty = document.getElementById("emptyState");
const count = document.getElementById("bookCount");
const fileInput = document.getElementById("fileInput");
const toastEl = document.getElementById("toast");
const colors = [
  ["#456451","#263d31"],["#76505a","#49323a"],["#465b75","#293d55"],
  ["#8b704d","#57452f"],["#526d70","#30484b"],["#765e83","#483752"]
];
function toast(message){toastEl.textContent=message;toastEl.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>toastEl.classList.remove("show"),2600)}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{const store=req.result.createObjectStore(STORE,{keyPath:"id",autoIncrement:true});store.createIndex("name","name",{unique:false})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function allBooks(){return new Promise((resolve,reject)=>{const req=db.transaction(STORE).objectStore(STORE).getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function saveBook(book){return new Promise((resolve,reject)=>{const req=db.transaction(STORE,"readwrite").objectStore(STORE).add(book);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function deleteBook(id){return new Promise((resolve,reject)=>{const req=db.transaction(STORE,"readwrite").objectStore(STORE).delete(id);req.onsuccess=resolve;req.onerror=()=>reject(req.error)})}
function safeTitle(name){return name.replace(/\.pdf$/i,"").replace(/[_-]+/g," ").trim()||"Untitled PDF"}
function render(books,filter=""){
  grid.innerHTML="";
  const visible=books.filter(b=>b.name.toLowerCase().includes(filter.toLowerCase()));
  count.textContent=books.length;
  empty.classList.toggle("hidden",visible.length>0 || filter.length>0);
  if(filter && visible.length===0){grid.innerHTML='<p class="empty-state" style="grid-column:1/-1">No matching books found.</p>';return}
  visible.forEach((book,index)=>{
    const card=document.createElement("article");card.className="book-card";
    const open=document.createElement("button");open.className="book-open";
    const cover=document.createElement("div");cover.className="cover";
    const [c1,c2]=colors[index%colors.length];cover.style.background=`linear-gradient(145deg,${c1},${c2})`;
    const kicker=document.createElement("span");kicker.className="cover-kicker";kicker.textContent="LEAF LIBRARY";
    const title=document.createElement("strong");title.className="cover-title";title.textContent=safeTitle(book.name);
    const foot=document.createElement("span");foot.className="cover-foot";foot.textContent="PDF DOCUMENT";
    cover.append(kicker,title,foot);open.append(cover);
    open.addEventListener("click",()=>{const url=URL.createObjectURL(book.blob);const tab=window.open(url,"_blank");if(!tab){const a=document.createElement("a");a.href=url;a.download=book.name;a.click()}toast("Opening "+safeTitle(book.name))});
    const label=document.createElement("div");label.className="book-title";label.textContent=safeTitle(book.name);
    const meta=document.createElement("p");meta.className="book-meta";meta.textContent=formatSize(book.size);
    const del=document.createElement("button");del.className="delete-btn";del.textContent="×";del.setAttribute("aria-label","Remove "+book.name);
    del.addEventListener("click",async()=>{if(confirm("Remove this PDF from Leaf? The original file on your phone will not be deleted.")){await deleteBook(book.id);await refresh();toast("Removed from your Leaf library")}});
    card.append(del,open,label,meta);grid.append(card);
  });
}
function formatSize(bytes){if(!bytes)return"PDF";const mb=bytes/1048576;return mb>=1?mb.toFixed(1)+" MB":Math.max(1,Math.round(bytes/1024))+" KB"}
async function refresh(){const books=await allBooks();render(books,document.getElementById("searchInput").value)}
async function importFiles(files){
  let added=0;
  for(const file of files){
    if(file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf"))continue;
    try{await saveBook({name:file.name,size:file.size,type:"application/pdf",blob:file,addedAt:Date.now()});added++}
    catch(e){console.error(e);toast("Could not save "+file.name+". Check available storage.");}
  }
  await refresh();
  if(added)toast(added+" PDF"+(added===1?"":"s")+" added to your library");
  fileInput.value="";
}
document.getElementById("importBtn").addEventListener("click",()=>fileInput.click());
document.getElementById("emptyImport").addEventListener("click",()=>fileInput.click());
fileInput.addEventListener("change",e=>importFiles([...e.target.files]));
document.getElementById("searchToggle").addEventListener("click",()=>{document.getElementById("searchArea").classList.toggle("hidden");document.getElementById("searchInput").focus()});
document.getElementById("searchInput").addEventListener("input",refresh);
(async()=>{try{db=await openDB();await refresh()}catch(e){console.error(e);toast("Local storage could not start in this browser.")}})();
if("serviceWorker" in navigator && location.protocol.startsWith("http")){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.error))}
