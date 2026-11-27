// Keep a JPEG until Google confirms the same capture identifier.
const uploads = (() => {
  const status = document.querySelector('#queueStatus');
  let database, busy = false, requested = false;
  function open() {
    if (!database) database = new Promise((resolve,reject) => {
      const req = indexedDB.open('yue-min-graduasi-2026',1);
      req.onupgradeneeded = () => req.result.createObjectStore('photos',{keyPath:'id'});
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {database = null; reject(req.error)};
    });
    return database;
  }
  async function run(mode, action) {
    const db = await open();
    return new Promise((resolve,reject) => {
      const tx = db.transaction('photos',mode);
      const req = action(tx.objectStore('photos'));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  }
  function encode(blob) {
    return new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
  async function flush() {
    if (busy) {requested = true; return}
    busy = true;
    try {
      const keys = await run('readonly',s => s.getAllKeys());
      if (!keys.length) return;
      if (!navigator.onLine || !window.DRIVE_URL) {
        status.textContent = 'Foto menunggu dalam peranti ('+keys.length+'). '+(navigator.onLine?'Menunggu sambungan ke folder sekolah.':'Muat naik akan disambung apabila dalam talian.');
        return;
      }
      for (const id of keys) {
        const item = await run('readonly',s => s.get(id));
        if (!item) continue;
        status.textContent = 'Sedang menyimpan foto ke Google Drive…';
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(),60000);
        try {
          const response = await fetch(window.DRIVE_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},credentials:'omit',signal:controller.signal,body:JSON.stringify({id,name:item.name,mime:'image/jpeg',data:await encode(item.blob)})});
          const receipt = await response.json();
          if (!response.ok || !receipt.ok || receipt.id !== id) throw Error();
        } finally {clearTimeout(timer)}
        await run('readwrite',s => s.delete(id));
      }
      status.textContent = 'Foto telah disimpan ke Google Drive sekolah.';
    } catch {
      status.textContent = 'Belum dapat menyimpan ke Google Drive. Buka semula aplikasi untuk mencuba lagi.';
    } finally {
      busy = false;
      if (requested) {requested = false; setTimeout(flush,0)}
    }
  }
  async function add(item) {
    await run('readwrite',s => s.put(item));
    status.textContent = 'Foto disimpan sementara pada peranti.';
    void flush();
  }
  addEventListener('online',flush); addEventListener('pageshow',flush);
  document.addEventListener('visibilitychange',() => {if(!document.hidden) flush()});
  setInterval(() => {if(!document.hidden) flush()},30000);
  return {add};
})();
