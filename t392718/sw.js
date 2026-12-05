// 한 번 설치한 버전의 파일을 통째로 저장해 두고 그대로 보여준다 (버전이 섞이지 않음).
// 새로 배포하면 이 파일이 바뀌고, 모든 파일을 내용 확인까지 마친 뒤에만 새 버전으로 넘어간다 → 다음에 열 때 반영.
const PREFIX = 'trip::t392718::'; // 다른 여행의 저장본은 건드리지 않음
const CACHE = PREFIX + '8624c765f5a4';
const FILES = {"index.html": "c3f753ee3c5af8985e475d8053a0b5fd1ec9ffcbd5d5a31f6349003f1141342e", "app.enc": "a41374a6bfbf0ae05f9e1a48f9d3200691a796c6557cf5544a7c106972a4e251", "manifest.webmanifest": "e3075b5ae4a19902471ae09f40d6598f6e9797307ce7cdf628d9505e7bb6c7d1", "icon-192.png": "f65e037e110662b37b557e15e66f1d799fec820c161762d3e91a6ab713466b65", "icon-512.png": "ee9cce95471124e214107c3bb3891df2634d862c7d8154f3698caa43882a33e4", "d1.enc": "a9390ed991474fe494d46eeb55eebcc373f7ee79e4c4724b2447bc1f46afbc34", "d2.enc": "091dd74ce395368e643e9fa3927b1c0f3c018cad231db41e5aa2b1b849db1a9b", "d3.enc": "b7d3a7d8c379704b6920f05c5b4442e44f9ff244966f5d10b9a1c29fa8706740", "d4.enc": "8d9729799cf6f024dad2a9340b8938321efc0c90a04fbc947d26157e5fb241b6", "d5.enc": "ef0f56b06213f4be0a199e8a76a1ba11e0502cb295ff2bb56632d8f4cd519911", "d6.enc": "5a03938dba480923b0abab58069f96c003bdd06dc4b1d57918c56f83233ee5a1", "d7.enc": "7a8a4c9ac0fac8bcbbf9cdc0489184a2f34f987779280f05b88013dbefa84539", "d8.enc": "03de7df22375d36600921a783e0dd22bb1ba17c1d30adb997f1cd82853635b46", "d9.enc": "057769387de5c0c6e4c7887a8d5bf13a45d934bf0172b87c5d61cf68aa847c4a", "pdf.min.mjs": "522ad2c83bc8a0010e7f0cc60d0892b77c8d2bf2c9702dc12288311d94270f42", "pdf.worker.min.mjs": "b4c8353ded0d88d2e2009574a29eb4e0c3ff7e942ecdf51ef5f71566a9667f31", "pdfjs-LICENSE.txt": "0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594"}; // {파일: SHA-256}

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    // 먼저 전부 받아서 확인한 다음 저장한다. 하나라도 다르면 설치를 실패시키고 이전 버전을 계속 쓴다.
    const got = await Promise.all(Object.entries(FILES).map(async ([name, hash]) => {
      const res = await fetch(new Request(name, { cache: 'reload' }));
      if (!res.ok) throw new Error('load ' + name);
      if (hex(await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer())) !== hash) throw new Error('mismatch ' + name);
      return [name, res];
    }));
    const cache = await caches.open(CACHE);
    await Promise.all(got.map(([name, res]) => cache.put(name === 'index.html' ? './' : name, res)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = e.request.mode === 'navigate' ? './' : e.request;
    return (await cache.match(key, { ignoreSearch: true })) || fetch(e.request);
  })());
});
