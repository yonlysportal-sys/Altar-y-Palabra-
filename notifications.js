
import { LocalNotifications } from '@capacitor/local-notifications';

const isNative = () =>
  typeof window !== 'undefined' &&
  !!window.Capacitor &&
  typeof window.Capacitor.isNativePlatform === 'function' &&
  window.Capacitor.isNativePlatform();

const TEST_ID = 71001;
const DAILY_IDS = [71002, 71003, 71004];
const STORAGE_KEY = 'altarNotificationsActivatedV1';

function updateStatus(message, isError = false) {
  const status = document.getElementById('notificationTestStatus');
  if (!status) return;

  status.textContent = message;
  status.style.color = isError ? '#dc2626' : '#059669';
}

function saveActivationState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      activated: true,
      date: new Date().toISOString()
    }));
    return true;
  } catch (error) {
    console.error('No se pudo guardar el estado:', error);
    return false;
  }
}

function getActivationState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (error) {
    return null;
  }
}

async function restoreActivationState() {
  const saved = getActivationState();

  if (!saved || saved.activated !== true) return;

  try {
    if (!isNative()) {
      updateStatus('La prueba ya fue registrada anteriormente.');
      return;
    }

    const permission = await LocalNotifications.checkPermissions();

    if (permission.display === 'granted') {
      updateStatus(
        '¡Avisos diarios activados! ' +
        'Bosquejo: 7:00 a. m. | ' +
        'Píldora: 8:00 a. m. | ' +
        'Lectura: 8:00 p. m. ' +
        'Prueba registrada correctamente.'
      );
    } else {
      updateStatus(
        'La prueba se realizó anteriormente, pero el permiso ' +
        'de notificaciones ya no está concedido. Pulsa para activarlo.',
        true
      );
    }
  } catch (error) {
    console.error('Error recuperando estado:', error);
    updateStatus(
      'La prueba ya fue registrada anteriormente. ' +
      'Puedes volver a comprobar los avisos.'
    );
  }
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

// Esperar a que las funciones de navegación estén disponibles.
async function waitForAppNavigation() {
  const startedAt = Date.now();

  while (Date.now() - startedAt < 8000) {
    if (
      typeof window.switchTab === 'function' &&
      document.getElementById('sec-biblia')
    ) {
      return true;
    }

    await new Promise(resolve => setTimeout(resolve, 150));
  }

  console.warn(
    'La navegación de Altar & Palabra no estuvo disponible a tiempo.'
  );

  return false;
}

// Abrir la sección correspondiente al tocar una notificación.
async function openNotificationDestination(destination) {
  await waitForAppNavigation();

  switch (destination) {
    case 'outlines': {
      if (typeof window.openDailyOutlineFromGuide === 'function') {
        window.openDailyOutlineFromGuide();
      } else if (typeof window.switchTab === 'function') {
        window.switchTab('bosquejos');
      }
      break;
    }

    case 'pills': {
      if (typeof window.switchTab === 'function') {
        window.switchTab('planes');
      }

      setTimeout(() => {
        const pills = document.getElementById('faithPillsList');
        const card = pills?.closest('.card') || pills;

        if (card) {
          card.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
          });
        }
      }, 350);

      break;
    }

    case 'bible': {
      if (typeof window.switchTab === 'function') {
        window.switchTab('biblia');
      }

      if (typeof window.switchBibleSubtab === 'function') {
        window.switchBibleSubtab('reading');
      }

      setTimeout(() => {
        const reading = document.getElementById('bibleReadingView');

        if (reading) {
          reading.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        }
      }, 350);

      break;
    }

    case 'home':
    default:
      break;
  }
}

// Detectar cuando el usuario toca una notificación.
LocalNotifications.addListener(
  'localNotificationActionPerformed',
  action => {
    try {
      const notification = action?.notification || {};
      const payload = notification.data || notification.extra || {};

      const destination =
        payload.destination ||
        ({
          71001: 'home',
          71002: 'outlines',
          71003: 'pills',
          71004: 'bible'
        }[Number(notification.id)] || 'home');

      console.log(
        'Notificación abierta:',
        notification.id,
        'Destino:',
        destination
      );

      openNotificationDestination(destination);

    } catch (error) {
      console.error(
        'No se pudo abrir el destino de la notificación:',
        error
      );
    }
  }
).catch(error => {
  console.error(
    'No se pudo registrar el evento de notificaciones:',
    error
  );
});

// Notificación de prueba.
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
      data: { destination: 'home' },
      extra: { destination: 'home' },
      smallIcon: 'ic_stat_altar',
      iconColor: '#2E7D32'
    }]
  });

  return 'Prueba programada. Recibirás un aviso en 10 segundos.';
}

// Programar los tres recordatorios diarios.
async function scheduleDailyReminders() {
  await ensurePermission();

  // Evitar recordatorios duplicados.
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
        data: { destination: 'outlines' },
        extra: { destination: 'outlines' },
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
        data: { destination: 'pills' },
        extra: { destination: 'pills' },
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
        data: { destination: 'bible' },
        extra: { destination: 'bible' },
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

// Funciones disponibles para el resto de la aplicación.
window.AltarNotifications = {
  isNative: isNative(),
  requestPermission: ensurePermission,
  test: testNotification,
  scheduleDailyReminders,
  cancel: cancelNotification
};

// Botón de activación.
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

      const saved = saveActivationState();

      testButton.textContent = 'Volver a probar notificación';

      updateStatus(
        '¡Avisos diarios activados! ' +
        'Bosquejo: 7:00 a. m. | ' +
        'Píldora: 8:00 a. m. | ' +
        'Lectura: 8:00 p. m. ' +
        testMessage +
        (saved
          ? ' Estado guardado correctamente.'
          : ' Avisos programados, pero no se pudo guardar el estado.'),
        !saved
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

      if (!getActivationState()?.activated) {
        testButton.textContent = originalText;
      }
    }
  });
}

// Restaurar el mensaje al entrar nuevamente en la APK.
restoreActivationState().then(() => {
  if (getActivationState()?.activated && testButton) {
    testButton.textContent = 'Volver a probar notificación';
  }
});
