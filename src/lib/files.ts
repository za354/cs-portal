// Students' own files, kept in this browser (IndexedDB) so they use no server space.
function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('csp-locker', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('files', { keyPath: 'id' }).createIndex('owner', 'owner');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('files', mode);
      const request = work(tx.objectStore('files'));
      tx.oncomplete = () => { resolve(request.result); open.result.close(); };
      tx.onabort = () => { reject(tx.error); open.result.close(); };
    };
  });
}

export const files = {
  list: (owner: string) => run<any[]>('readonly', (s) => s.index('owner').getAll(owner)).then((rows) => rows.sort((a, b) => b.added - a.added)),
  add: (owner: string, file: File) => run('readwrite', (s) => s.add({ id: crypto.randomUUID(), owner, name: file.name, size: file.size, added: Date.now(), blob: file })),
  remove: (id: string) => run('readwrite', (s) => s.delete(id)),
};
