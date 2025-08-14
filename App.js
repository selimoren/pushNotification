import React, { useEffect, useState} from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getFcmToken, registerListenerWithFCM } from './src/utils/fcmHelper';

const App = () => {

   const [token, setToken] = useState('');

  useEffect(() => {
    (async () => {
      const token = await getFcmToken();
      console.log('TOKEN:', token || 'Token alınamadı');
    })();
  }, []);

  useEffect(() => {
    const unsubscribe = registerListenerWithFCM();
    return unsubscribe;
  }, []);

  return (
    <View style={styles.container}>
      <Text>App</Text>
      <Text selectable>{token}</Text>
    </View>
  );
};

export default App;

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
