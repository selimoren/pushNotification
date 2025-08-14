import notifee, { EventType } from '@notifee/react-native';
import messaging from '@react-native-firebase/messaging';
import { Platform, PermissionsAndroid } from 'react-native';

export const getFcmToken = async () => {
  let token = null;

  const granted = await checkApplicationNotificationPermission();
  if (!granted) {
    console.log('Notifications not granted');
    return null;
  }

  await registerAppWithFCM();

  try {
    token = await messaging().getToken();
    console.log('getFcmToken --->', token);
  } catch (error) {
    console.log('getFcmToken Device Token error', error);
  }
  return token;
};

export async function registerAppWithFCM() {
  try {
    const isRegistered = messaging().isDeviceRegisteredForRemoteMessages;
    console.log('registerAppWithFCM status', isRegistered);

    if (!isRegistered) {
      await messaging().registerDeviceForRemoteMessages();
      console.log('Device registered for remote messages');
    }
  } catch (error) {
    console.log('registerDeviceForRemoteMessages error', error);
  }
}

export async function unRegisterAppWithFCM() {
  try {
    const isRegistered = messaging().isDeviceRegisteredForRemoteMessages;
    console.log('unRegisterAppWithFCM status', isRegistered);

    if (isRegistered) {
      await messaging().unregisterDeviceForRemoteMessages();
      console.log('Device unregistered for remote messages');
    }
    await messaging().deleteToken();
  } catch (error) {
    console.log('unregisteredDeviceForRemoteMessages/deleteToken error', error);
  }
}

/**
 * Android 13+ için POST_NOTIFICATIONS,
 * iOS için APNs izni ister.
 * true/false döner.
 */
export const checkApplicationNotificationPermission = async () => {
  if (Platform.OS === 'android') {
    if (Platform.Version >= 33) {
      const res = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
      return res === PermissionsAndroid.RESULTS.GRANTED;
    }
    return true; // Android 12 ve altı runtime izni yok
  } else {
    // iOS için
    const authStatus = await messaging().requestPermission();
    return (
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL
    );
  }
};

/**
 * App açıkken mesajları dinler, notifee ile gösterir.
 * Unsubscribe fonksiyonu döner.
 */
export function registerListenerWithFCM() {
  // Foreground FCM mesajları
  const unsubscribeOnMessage = messaging().onMessage(async remoteMessage => {
    console.log('onMessage Received:', JSON.stringify(remoteMessage));
    const title = remoteMessage?.notification?.title;
    const body = remoteMessage?.notification?.body;

    if (title && body) {
      await onDisplayNotification(title, body, remoteMessage?.data);
    }
  });

  // Notifee foreground eventleri (tıklama vs.)
  const unsubscribeNotifee = notifee.onForegroundEvent(({ type, detail }) => {
    switch (type) {
      case EventType.DISMISSED:
        console.log('User dismissed notification', detail.notification);
        break;
      case EventType.PRESS:
        console.log('User pressed notification', detail.notification);
        break;
    }
  });

  // Bildirimden açılma (app background → foreground)
  const unsubscribeOpened = messaging().onNotificationOpenedApp(remoteMessage => {
    console.log('onNotificationOpenedApp:', JSON.stringify(remoteMessage));
  });

  // App quit state iken bildirimle açıldı mı?
  messaging()
    .getInitialNotification()
    .then(remoteMessage => {
      if (remoteMessage) {
        console.log(
          'App opened from quit by notification:',
          JSON.stringify(remoteMessage.notification)
        );
      }
    });

  return () => {
    unsubscribeOnMessage();
    unsubscribeOpened();
    unsubscribeNotifee();
  };
}

async function onDisplayNotification(title, body, data) {
  console.log('onDisplayNotification ...', JSON.stringify(data));

  // iOS için izin (Android’de no-op)
  await notifee.requestPermission();

  // Android channel
  const channelId = await notifee.createChannel({
    id: 'default',
    name: 'Default Channel',
    importance: 4, // HIGH
  });

  await notifee.displayNotification({
    title,
    body,
    data,
    android: {
      channelId,
      pressAction: { id: 'default' },
    },
  });
}
