import { useEffect, useState } from 'react';
import { Download, Wifi, WifiOff, Bell, CheckCircle2, CalendarClock } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export default function PWAControls() {
  const [online, setOnline] = useState(navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true || Capacitor.isNativePlatform());
  const [permission, setPermission] = useState('Notification' in window ? Notification.permission : 'unsupported');
  const [message, setMessage] = useState('');
  const isNative = Capacitor.isNativePlatform();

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
    if (isNative) {
      try {
        const permissionResult = await LocalNotifications.requestPermissions();
        if (permissionResult.display !== 'granted') { setMessage('Allow notifications in Android settings to continue.'); return; }
        await LocalNotifications.createChannel({
          id: 'melaku-test-alerts',
          name: 'Melaku Homes test alerts',
          description: 'Sound check for Melaku Homes notifications',
          importance: 5,
          visibility: 1,
          sound: 'default'
        });
        await LocalNotifications.schedule({ notifications: [{
          id: 1102,
          channelId: 'melaku-test-alerts',
          title: 'Melaku Homes notification test',
          body: 'Notifications are working on this device.',
          schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true },
          smallIcon: 'ic_stat_icon_config_sample'
        }] });
        setMessage('Test notification scheduled for about 5 seconds from now.');
      } catch { setMessage('Android could not schedule the test. Check notification permission in Settings.'); }
      return;
    }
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

  async function scheduleTwentyMinuteTest() {
    if (!isNative) { setMessage('The 20-minute offline sound test is available in the Android app.'); return; }
    try {
      const permissionResult = await LocalNotifications.requestPermissions();
      if (permissionResult.display !== 'granted') { setMessage('Please allow Melaku Homes notifications in Android settings.'); return; }
      await LocalNotifications.createChannel({
        id: 'melaku-test-alerts',
        name: 'Melaku Homes test alerts',
        description: 'Sound check for Melaku Homes notifications',
        importance: 5,
        visibility: 1,
        sound: 'default'
      });
      await LocalNotifications.cancel({ notifications: [{ id: 1103 }] });
      await LocalNotifications.schedule({ notifications: [{
        id: 1103,
        channelId: 'melaku-test-alerts',
        title: 'Melaku Homes',
        body: 'Your countdown starts tomorrow!',
        schedule: { at: new Date(Date.now() + 20 * 60 * 1000), allowWhileIdle: true },
        smallIcon: 'ic_stat_icon_config_sample'
      }] });
      setMessage('One sound test is scheduled for 20 minutes from now: “Your countdown starts tomorrow!”');
    } catch { setMessage('Could not schedule the 20-minute test. Check Android notification and alarm permissions.'); }
  }

  async function enableOfflineDailyReminder() {
    try {
      const permissionResult = await LocalNotifications.requestPermissions();
      if (permissionResult.display !== 'granted') { setMessage('Please allow Melaku Homes notifications in Android settings.'); return; }
      await LocalNotifications.createChannel({
        id: 'melaku-daily-reminders',
        name: 'Melaku Homes daily reminders',
        description: 'Daily offline countdown reminder at 05:00 PM device time (11:00 Ethiopian clock)',
        importance: 4,
        visibility: 1,
        sound: 'default'
      });
      await LocalNotifications.cancel({ notifications: [{ id: 1101 }] });
      await LocalNotifications.schedule({ notifications: [{
        id: 1101,
        title: 'Melaku Homes reminder',
        body: 'Your Melaku Homes countdown reminder is here. Keep moving forward!',
        channelId: 'melaku-daily-reminders',
        schedule: { on: { hour: 17, minute: 0 }, repeats: true, allowWhileIdle: true },
        smallIcon: 'ic_stat_icon_config_sample'
      }] });
      setMessage('Daily offline reminder scheduled for 5:00 PM device time (11:00 Ethiopian clock). Keep notifications enabled.');
    } catch { setMessage('Could not schedule the reminder. Check Android notification and alarm permissions.'); }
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
        {isNative && <button className="outline small" onClick={scheduleTwentyMinuteTest}><Bell size={15} /> Test sound in 20 minutes</button>}
        {isNative && <button className="outline small" onClick={enableOfflineDailyReminder}><CalendarClock size={15} /> Schedule daily offline reminder</button>}
      </div>
      <p className="pwa-note">{online ? 'Pages and app files are saved for offline use after they load online.' : 'Offline mode: the saved website and countdown remain available. Live listings, sign-in and forms need internet.'}</p>
      {isNative && <p className="pwa-note">Android app reminders are scheduled locally for 5:00 PM device time (11:00 Ethiopian clock) and can work without internet. Set your phone's time zone to Ethiopia (Africa/Addis_Ababa).</p>}
      {message && <p className="pwa-message" role="status">{message}</p>}
    </section>
  );
}
