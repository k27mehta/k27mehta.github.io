// Decrypts the Standout case study in the browser. The password is never stored or sent anywhere.
// File layout: 16-byte salt, 12-byte IV, then AES-256-GCM data.
const folder = '../Assets/standout/';
const form = document.getElementById('lock');

async function open(file, password) {
  const response = await fetch(folder + file);
  if (!response.ok) throw new Error('download');
  const bytes = new Uint8Array(await response.arrayBuffer());
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: bytes.slice(0, 16), iterations: 600000 },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(16, 28) }, key, bytes.slice(28));
}

function explain(error) {
  return error.name === 'OperationError'
    ? 'That password didn’t work. Check it and try again.'
    : 'The project couldn’t be downloaded. Check your connection and try again.';
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('password');
  const button = form.querySelector('button');
  const alert = form.querySelector('[role=alert]');
  const password = input.value.trim();
  button.disabled = true;
  alert.textContent = '';
  try {
    const page = await open('page.bin', password);
    document.getElementById('main').innerHTML = new TextDecoder().decode(page);
    scrollTo(0, 0);
    initPage();
    prepareVideo(password);
  } catch (error) {
    alert.textContent = explain(error);
    button.disabled = false;
    input.select();
  }
});

function prepareVideo(password) {
  const button = document.getElementById('load-video');
  button.addEventListener('click', async () => {
    button.disabled = true;
    button.textContent = 'Loading…';
    try {
      const data = await open('video.bin', password);
      const video = document.createElement('video');
      Object.assign(video, { controls: true, playsInline: true, src: URL.createObjectURL(new Blob([data], { type: 'video/mp4' })) });
      video.style.maxWidth = '300px';
      document.getElementById('video-poster').replaceWith(video);
      button.parentElement.remove();
      video.play();
    } catch (error) {
      button.disabled = false;
      button.textContent = 'Couldn’t load the video. Try again';
    }
  });
}
