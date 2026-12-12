
import { LocalNotifications } from '@capacitor/local-notifications';

const isNative = () =>
  typeof window !== 'undefined' &&
  !!window.Capacitor &&
  typeof window.Capacitor.isNativePlatform === 'function' &&
  window.Capacitor.isNativePlatform();

const TEST_ID = 71001;

const DAILY_IDS = [71002, 71003, 71004];

function updateStatus(message, isError = false) {
  const status = document.getElementById('notificationTestStatus');
  if (!status) return;

  status.textContent = message;
  status.style.color = isError ? '#dc2626' : '#059669';
}

async function ensurePermission() {
  if (!isNative()) {
    throw new Error(
      'Esta función está disponible dentro de la APK instalada.'
    );
  }

  let permission = await LocalNotifications.checkPermissions();

  if (permission.display !== 'granted') {
    permission = await LocalNotifications.requestPermissions();
  }

  if (permission.display !== 'granted') {
    throw new Error(
      'No se concedió permiso para mostrar notificaciones.'
    );
  }
}

async function testNotification() {
  await ensurePermission();

  await LocalNotifications.schedule({
    notifications: [{
      id: TEST_ID,
      title: 'Altar & Palabra',
      body: '¡Las notificaciones están activadas! Que Dios bendiga tu tiempo con Él.',
      schedule: {
        at: new Date(Date.now() + 10000)
      },
      smallIcon: 'ic_stat_altar',
      iconColor: '#2E7D32'
    }]
  });

  return 'Prueba programada. Recibirás un aviso en 10 segundos.';
}

async function scheduleDailyReminders() {
  await ensurePermission();

  // Cancelar recordatorios anteriores para evitar duplicados.
  await LocalNotifications.cancel({
    notifications: DAILY_IDS.map(id => ({ id }))
  });

  await LocalNotifications.schedule({
    notifications: [
      {
        id: 71002,
        title: 'Altar & Palabra - Bosquejo del día',
        body: 'Dedica unos minutos a preparar y compartir la Palabra de Dios.',
        schedule: {
          on: { hour: 7, minute: 0 },
          repeats: true
        },
        smallIcon: 'ic_stat_altar',
        iconColor: '#2E7D32'
      },
      {
        id: 71003,
        title: 'Altar & Palabra - Píldora de Fe',
        body: 'Tu alimento espiritual diario te espera. Abre Altar & Palabra.',
        schedule: {
          on: { hour: 8, minute: 0 },
          repeats: true
        },
        smallIcon: 'ic_stat_altar',
        iconColor: '#2E7D32'
      },
      {
        id: 71004,
        title: 'Altar & Palabra - Lectura bíblica',
        body: 'Regálale al Señor unos minutos y medita en su Palabra.',
        schedule: {
          on: { hour: 20, minute: 0 },
          repeats: true
        },
        smallIcon: 'ic_stat_altar',
        iconColor: '#2E7D32'
      }
    ]
  });

  return '¡Recordatorios diarios programados correctamente!';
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
  scheduleDailyReminders,
  cancel: cancelNotification
};

// Botón de activación de notificaciones.
const testButton = document.getElementById(
  'enableNotificationTestBtn'
);

if (testButton) {
  testButton.addEventListener('click', async () => {
    testButton.disabled = true;

    const originalText = testButton.textContent;
    testButton.textContent = 'Activando avisos...';

    updateStatus(
      'Comprobando permisos y programando recordatorios...'
    );

    try {
      await scheduleDailyReminders();

      const testMessage = await testNotification();

      updateStatus(
        '¡Avisos diarios activados! ' +
        'Bosquejo: 7:00 a. m. | ' +
        'Píldora: 8:00 a. m. | ' +
        'Lectura: 8:00 p. m. ' +
        testMessage
      );

    } catch (error) {
      console.error(
        'Error al activar notificaciones:',
        error
      );

      updateStatus(
        error?.message ||
        'No se pudieron programar las notificaciones.',
        true
      );

    } finally {
      testButton.disabled = false;
      testButton.textContent = originalText;
    }
  });
}
