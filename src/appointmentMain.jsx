import React from 'react';
import { createRoot } from 'react-dom/client';
import Appointment from './pages/Appointment.jsx';
const kind = document.body.dataset.appointmentKind;
createRoot(document.getElementById('root')).render(<Appointment kind={kind} />);
