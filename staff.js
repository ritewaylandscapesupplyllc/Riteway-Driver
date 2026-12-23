(() => {
  'use strict';
  // The UI gate is for usability. Firebase rules and the service enforce roles.
  document.documentElement.classList.add('staff-locked');
  const firebaseConfig = {
      apiKey: "AIzaSyDmyq_bxVHipY5UxZY-28sXUu0-fJvL69I",
      authDomain: "ritewaytracking-3e9d0.firebaseapp.com",
      databaseURL: "https://ritewaytracking-3e9d0-default-rtdb.firebaseio.com",
      projectId: "ritewaytracking-3e9d0",
      storageBucket: "ritewaytracking-3e9d0.firebasestorage.app",
      messagingSenderId: "817275576166",
      appId: "1:817275576166:web:56a92bcaf8f60d52a0b2a7"
    };
  const firebase = window.firebase;
  const app = firebase.initializeApp(firebaseConfig, 'dispatch');
  const auth = app.auth();
  let unlock, activeUid;
  const ready = new Promise(resolve => { unlock = resolve; });
  const photos = new Map();
  const validPath = /^scaleTickets\/\d{4}\/[\w-]{1,128}\/\d+\.jpg$/;
  function ticketPath(data) {
    if (typeof data.storagePath === 'string' && validPath.test(data.storagePath)) return data.storagePath;
    // Older records may only have a download link. Extract its path, never use the token.
    try {
      const link = new URL(data.downloadUrl || data.imageUrl || data.url);
      const prefix = '/v0/b/' + firebaseConfig.storageBucket + '/o/';
      if (link.origin !== 'https://firebasestorage.googleapis.com' || !link.pathname.startsWith(prefix)) return '';
      const path = decodeURIComponent(link.pathname.slice(prefix.length));
      return validPath.test(path) ? path : '';
    } catch { return ''; }
  }
  async function ticketUrl(path) {
    if (!activeUid || typeof path !== 'string' || !validPath.test(path)) throw new Error('Invalid photo');
    if (!photos.has(path)) {
      photos.set(path, (async () => {
        const url = 'https://riteway-admin-api.onrender.com/tickets/' + path.slice('scaleTickets/'.length);
        const response = await fetch(url, {
          headers: await window.staffPortal.headers(), cache: 'no-store', redirect: 'error'
        });
        if (!response.ok) throw new Error('Photo unavailable');
        const bytes = new Uint8Array(await response.arrayBuffer());
        const isJpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
        const isPng = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
        const tag = String.fromCharCode(...bytes.slice(4, 12));
        const type = isJpeg ? 'image/jpeg' : isPng ? 'image/png' :
          tag.endsWith('WEBP') ? 'image/webp' : /^ftyp(heic|heix|mif1|hevc)/.test(tag) ? 'image/heic' : null;
        if (!type || !activeUid) throw new Error('Invalid ticket photo');
        return URL.createObjectURL(new Blob([bytes], { type }));
      })().catch(error => { photos.delete(path); throw error; }));
    }
    return photos.get(path);
  }
  function showTicket(img, path) {
    img.removeAttribute('src');
    img.dataset.ticketPath = path;
    if (!path) return;
    ticketUrl(path).then(url => {
      if (img.dataset.ticketPath === path) img.src = url;
    }).catch(() => {
      if (img.dataset.ticketPath === path) img.alt = 'Photo unavailable';
    });
  }
  window.staffPortal = {
    ticketPath, ticketUrl, showTicket,
    ready,
    db: app.database(),
    async headers() {
      const user = auth.currentUser;
      if (!user || user.uid !== activeUid) throw new Error('Please sign in.');
      return { Authorization: 'Bearer ' + await user.getIdToken() };
    },
    escapeHTML(value) {
      const span = document.createElement('span');
      span.textContent = String(value);
      return span.innerHTML;
    }
  };

  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });
  window.addEventListener('pagehide', () => {
    document.documentElement.classList.add('staff-locked');
    for (const pending of photos.values()) pending.then(url => URL.revokeObjectURL(url)).catch(() => {});
    photos.clear();
  });

  document.addEventListener('DOMContentLoaded', async () => {
    const gate = document.createElement('main');
    gate.id = 'staffGate';
    gate.innerHTML = `
      <form id="staffForm">
        <img src="riteway-logo.png" alt="Riteway">
        <h1>Dispatch sign in</h1>
        <label for="staffEmail">Work email</label>
        <input id="staffEmail" type="email" autocomplete="username" required>
        <label for="staffPassword">Password</label>
        <input id="staffPassword" type="password" autocomplete="current-password" required>
        <button disabled type="submit">Sign in</button>
        <p role="status">Checking access…</p>
      </form>`;
    document.body.prepend(gate);
    const form = gate.querySelector('form');
    const submit = form.querySelector('button');
    const message = form.querySelector('p');
    const password = form.querySelector('#staffPassword');
    const signOut = document.createElement('button');
    signOut.className = 'staff-sign-out';
    signOut.textContent = 'Sign out';
    signOut.onclick = async () => {
      document.documentElement.classList.add('staff-locked');
      await auth.signOut();
    };
    const menu = document.getElementById('sideMenu');
    menu.querySelector('.side-menu-footer').append(signOut);

    form.onsubmit = async event => {
      event.preventDefault();
      submit.disabled = true;
      message.textContent = 'Checking access…';
      try {
        await auth.signInWithEmailAndPassword(form.querySelector('#staffEmail').value.trim(), password.value);
      } catch {
        message.textContent = 'Could not sign in. Check your email and password and try again.';
        submit.disabled = false;
      } finally {
        password.value = '';
      }
    };
    try {
      await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
      auth.onIdTokenChanged(async user => {
        if (activeUid && user?.uid !== activeUid) {
          document.documentElement.classList.add('staff-locked');
          location.reload();
          return;
        }
        if (!user) {
          submit.disabled = false;
          if (message.textContent === 'Checking access…') message.textContent = '';
          return;
        }
        try {
          const token = await user.getIdTokenResult();
          if (auth.currentUser !== user) return;
          if (token.claims.role !== 'dispatch') throw new Error('Unauthorized');
          activeUid = user.uid;
          gate.remove();
          document.documentElement.classList.remove('staff-locked');
          unlock();
        } catch {
          document.documentElement.classList.add('staff-locked');
          message.textContent = 'Dispatch access is required. Please check with your office.';
          await auth.signOut();
        }
      });
    } catch {
      message.textContent = 'Enable browser storage and reload this page to sign in.';
    }
  });
})();
