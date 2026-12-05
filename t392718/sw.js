// 한 번 설치한 버전의 파일을 통째로 저장해 두고 그대로 보여준다 (버전이 섞이지 않음).
// 새로 배포하면 이 파일이 바뀌고, 모든 파일을 내용 확인까지 마친 뒤에만 새 버전으로 넘어간다 → 다음에 열 때 반영.
const PREFIX = 'trip::t392718::'; // 다른 여행의 저장본은 건드리지 않음
const CACHE = PREFIX + 'c0d5bb40b3bd';
const FILES = {"index.html": "c3f753ee3c5af8985e475d8053a0b5fd1ec9ffcbd5d5a31f6349003f1141342e", "app.enc": "ec5b54e02aa97f4742a883cfc2cf592f1158c5deeba362062a6bb2f768ab7e99", "manifest.webmanifest": "e3075b5ae4a19902471ae09f40d6598f6e9797307ce7cdf628d9505e7bb6c7d1", "icon-192.png": "f65e037e110662b37b557e15e66f1d799fec820c161762d3e91a6ab713466b65", "icon-512.png": "ee9cce95471124e214107c3bb3891df2634d862c7d8154f3698caa43882a33e4", "d1.enc": "9c9be6c070cbf8db9acd26a0d75044e3f1218919a82bf163db3657ef76e19149", "d2.enc": "a221c3d7dd35ce155acedd3a393cac69d88e09f3029a0d7b2706889b067230a5", "d3.enc": "46a711ca219f367fc92608fd542d02667cb6365454cab63a5a108aa3789bf993", "d4.enc": "0cecea5e1d039be9da9a7647e83a48d2c5e74e7819151bb4eb20a257a7ac8da5", "d5.enc": "8e9c41f80ab0c6fd59633c9359c4ec128fc73a702b7aa361dd69d274b067f25b", "d6.enc": "fdc7203363633535ec4cdfb07715eedb02cc43514c7cbd5eccd01ba43edb9e61", "d7.enc": "8dbc0ba2cf5f9404615041c62a6614ddf46bb0ad4e3097a12cf4462d01059e81", "d8.enc": "2b1830fc9b42b9473ddf2ed455a575ebdda4afc1fa3a60d0e16ae9c4cf22b3c3", "d9.enc": "ba01948f50620602ead5b09e0552a876f6fce28b210a2e6fd374505426bb209c", "pdf.min.mjs": "522ad2c83bc8a0010e7f0cc60d0892b77c8d2bf2c9702dc12288311d94270f42", "pdf.worker.min.mjs": "b4c8353ded0d88d2e2009574a29eb4e0c3ff7e942ecdf51ef5f71566a9667f31", "pdfjs-LICENSE.txt": "0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594"}; // {파일: SHA-256}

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
