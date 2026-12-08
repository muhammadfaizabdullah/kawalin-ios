import { registerRootComponent } from 'expo';
import { installWebGeolocationPolyfill } from 'expo-location';
import { Platform } from 'react-native';

// Background task WAJIB didefinisikan di global scope sebelum komponen apa pun dirender.
import './src/services/locationTask';
import App from './App';

if (Platform.OS === 'web') {
  installWebGeolocationPolyfill();
}

registerRootComponent(App);
