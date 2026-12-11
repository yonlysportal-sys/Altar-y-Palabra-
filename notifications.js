
import { LocalNotifications } from '@capacitor/local-notifications';

const isNative = () =>
  typeof window !== 'undefined' &&
  !!window.Capacitor &&
  typeof window.Capacitor.isNativePlatform === 'function' &&
  window.Capacitor.isNativePlatform();

function updateStatus(message, isError = false) {
  const status = document.getElementById('notificationTestStatus');
  if (!status) return;
  status.textContent = message;
  status.style.color = isError ? '#dc2626' : '#059669';
}

async function ensurePermission() {
  if (!isNative()) {
    throw new Error('Esta función está disponible dentro de la APK instalada, no desde el navegador.');
  }

  let permission = await LocalNotifications.checkPermissions();

  if (permission.display !== 'granted') {
    permission = await LocalNotifications.requestPermissions();
  }

  if (permission.display !== 'granted') {
    throw new Error('No se concedió permiso. Activa las notificaciones de Altar & Palabra en los ajustes de Android.');
  }
}

async function testNotification() {
  await ensurePermission();

  await LocalNotifications.schedule({
    notifications: [{
      id: 71001,
      title: 'Altar & Palabra',
      body: '¡Las notificaciones están activadas! Que Dios bendiga tu tiempo con Él.',
      schedule: {
        at: new Date(Date.now() + 10000)
      },
      smallIcon: 'ic_stat_altar',
      iconColor: '#2E7D32'
    }]
  });

  return '¡Listo! En unos 10 segundos recibirás una notificación de prueba.';
}

async function scheduleDailyReminder({ id, title, body, hour, minute }) {
  await ensurePermission();

  if (
    !Number.isInteger(id) ||
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    throw new Error('La hora, los minutos o el identificador no son válidos.');
  }

  await LocalNotifications.schedule({
    notifications: [{
      id,
      title,
      body,
      schedule: {
        on: { hour, minute },
        repeats: true
      },
      smallIcon: 'ic_stat_altar',
      iconColor: '#2E7D32'
    }]
  });
}

async function cancelNotification(id) {
  await LocalNotifications.cancel({
    notifications: [{ id }]
  });
}

window.AltarNotifications = {
  isNative: isNative(),
  requestPermission: ensurePermission,
  test: testNotification,
  scheduleDailyReminder,
  cancel: cancelNotification
};

const testButton = document.getElementById('enableNotificationTestBtn');

if (testButton) {
  testButton.addEventListener('click', async () => {
    testButton.disabled = true;
    const originalText = testButton.textContent;
    testButton.textContent = 'Solicitando permiso…';

    updateStatus('Comprobando permisos de notificación…');

    try {
      const message = await testNotification();
      updateStatus(message);
    } catch (error) {
      console.error('Error al probar notificaciones:', error);
      updateStatus(
        error?.message || 'No se pudo programar la notificación.',
        true
      );
    } finally {
      testButton.disabled = false;
      testButton.textContent = originalText;
    }
  });
}
