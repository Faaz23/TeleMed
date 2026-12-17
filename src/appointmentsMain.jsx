import React from 'react';
import { createRoot } from 'react-dom/client';
import MyAppointments from './pages/MyAppointments.jsx';
import './appointments.css';
createRoot(document.getElementById('root')).render(<MyAppointments />);
