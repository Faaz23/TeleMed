import { defineConfig } from 'vite';
import { resolve } from 'node:path';
const page = file => resolve(process.cwd(), file);
export default defineConfig({
  optimizeDeps: { entries: ['index.html','login.html','new_user_appointment.html','existing_user_appointment.html','symptom_analysis.html','chatbot.html','my_appointments.html'] },
  server: { proxy: { '/api/appointments': 'http://127.0.0.1:3001', '/api/payment': 'http://127.0.0.1:3001', '/api/chat': 'http://127.0.0.1:3001', '/api/health': 'http://127.0.0.1:3001' } },
  build: { rollupOptions: { input: {
    main: page('index.html'), login: page('login.html'),
    newAppointment: page('new_user_appointment.html'), existingAppointment: page('existing_user_appointment.html'),
    symptomAnalysis: page('symptom_analysis.html'),
    chatbot: page('chatbot.html'), appointments: page('my_appointments.html'), demoPayment: page('demo_payment.html'),
  } } },
});
