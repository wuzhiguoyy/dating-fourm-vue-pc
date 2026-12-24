export const GOOGLE_CLIENT_ID = '509117265154-th8ag6lt70mt2ijdu6cks1fjtunj1poh.apps.googleusercontent.com';

let scriptPromise = null;

export function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.id) resolve(window.google.accounts.id);
      else { scriptPromise = null; reject(new Error('Google Identity Services did not initialize')); }
    };
    script.onerror = () => { scriptPromise = null; reject(new Error('Google Identity Services failed to load')); };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export async function renderGoogleButton(element, onCredential) {
  const googleId = await loadGoogleIdentity();
  if (!element || !element.isConnected) return;
  googleId.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: response => { if (response?.credential) onCredential(response.credential); },
    ux_mode: 'popup',
    auto_select: false,
    cancel_on_tap_outside: true
  });
  const width = Math.max(240, Math.min(360, Math.floor(element.getBoundingClientRect().width || 320)));
  googleId.renderButton(element, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'pill',
    logo_alignment: 'left',
    width
  });
}
