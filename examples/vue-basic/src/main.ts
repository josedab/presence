import { createApp } from 'vue';
import { createPresence } from '@presence/vue';
import App from './App.vue';

const app = createApp(App);

// Install presence plugin with client options
app.use(createPresence({
  serverUrl: 'ws://localhost:3001',
  autoConnect: true,
}));

app.mount('#app');
