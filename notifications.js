

import { LocalNotifications } from '@capacitor/local-notifications';

const isNative = () =>
  typeof window !== 'undefined' &&
  window.Capacitor &&
  window.Capacitor.isNativePlatform &&
  window.Capacitor.isNativePlatform();

async function ensurePermission() {
  if (!isNative()) {
    throw new Error(
      'Las notificaciones locales solo están disponibles dentro de la APK instalada.'
    );
  }

  let permission = await LocalNotifications.checkPermissions();

  if (permission.display !== 'granted') {
    permission = await LocalNotifications.requestPermissions();
  }

  if (permission.display !== 'granted') {
    throw new Error(
      'No se concedió permiso para mostrar notificaciones. Actívalo en los ajustes de Android.'
    );
  }
}

async function testNotification() {
  await ensurePermission();

  await LocalNotifications.schedule({
    notifications: [
      {
        id: 71001,
        title: 'Altar & Palabra',
        body: '¡Las notificaciones están activadas! Que Dios bendiga tu tiempo con Él.',
        schedule: {
          at: new Date(Date.now() + 10000)
        },
        smallIcon: 'ic_stat_altar',
        iconColor: '#2E7D32'
      }
    ]
  });

  return 'Se programó una notificación de prueba para dentro de 10 segundos.';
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
    notifications: [
      {
        id,
        title,
        body,
        schedule: {
          on: { hour, minute },
          repeats: true
        },
        smallIcon: 'ic_stat_altar',
        iconColor: '#2E7D32'
      }
    ]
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
