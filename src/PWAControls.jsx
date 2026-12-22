import { useEffect, useState } from 'react';
import { Download, Wifi, WifiOff, Bell, CheckCircle2 } from 'lucide-react';

export default function PWAControls() {
  const [online, setOnline] = useState(navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
  const [permission, setPermission] = useState('Notification' in window ? Notification.permission : 'unsupported');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    const onInstall = event => { event.preventDefault(); setInstallPrompt(event); };
    const onInstalled = () => { setInstalled(true); setInstallPrompt(null); setMessage('Melaku Homes is installed on this device.'); };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function installApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice?.outcome === 'accepted') setMessage('Installation started.');
    setInstallPrompt(null);
  }

  async function sendTestNotification() {
    if (!('Notification' in window)) { setPermission('unsupported'); setMessage('Notifications are not supported by this browser.'); return; }
    let current = Notification.permission;
    if (current !== 'granted') current = await Notification.requestPermission();
    setPermission(current);
    if (current !== 'granted') { setMessage('Please allow notifications in browser or device settings.'); return; }
    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        if (registration.showNotification) {
          await registration.showNotification('Melaku Homes notification test', { body: 'Notifications are enabled on this device.', icon: '/favicon.svg', badge: '/favicon.svg' });
          setMessage('Test notification sent. Check your notification tray.');
          return;
        }
      }
      new Notification('Melaku Homes notification test', { body: 'Notifications are enabled on this device.', icon: '/favicon.svg' });
      setMessage('Test notification sent.');
    } catch { setMessage('The browser could not display a notification. Check device notification settings.'); }
  }

  return (
    <section className="pwa-tools" aria-label="Offline and notification settings">
      <div className="pwa-status">
        <span className={online ? 'pwa-online' : 'pwa-offline'}>{online ? <Wifi size={15} /> : <WifiOff size={15} />}{online ? 'Online' : 'Offline mode'}</span>
        <span>{installed ? <><CheckCircle2 size={15} /> App installed</> : 'Use Melaku Homes on your phone or computer'}</span>
      </div>
      <div className="pwa-actions">
        {installPrompt && !installed && <button className="outline small" onClick={installApp}><Download size={15} /> Install app</button>}
        <button className="outline small" onClick={sendTestNotification}><Bell size={15} /> {permission === 'granted' ? 'Send test notification' : 'Enable notifications'}</button>
      </div>
      <p className="pwa-note">{online ? 'Pages and app files are saved for offline use after they load online.' : 'Offline mode: the saved website and countdown remain available. Live listings, sign-in and forms need internet.'}</p>
      {message && <p className="pwa-message" role="status">{message}</p>}
    </section>
  );
}
