// Treat non-loopback hosting as a fictional portfolio demo. Local workflow is unchanged.
export function isHostedDemo(hostname=window.location.hostname) {
  return !['localhost','127.0.0.1','[::1]','::1'].includes(hostname);
}
const key='telemed-portfolio-bookings-v1';
export const specialties=['Cardiology','Dermatology','Neurology','Pediatrics'];
export const doctors=['Example clinician A','Example clinician B','Example clinician C'];
export const methods=['video','audio','chat'];
export const future=value=>Number.isFinite(Date.parse(value))&&Date.parse(value)>Date.now();
export function makeBooking(fields,kind='new',random=globalThis.crypto) {
  if (!specialties.includes(fields.speciality)||!doctors.includes(fields.doctor)||!methods.includes(fields.communication)||!future(fields.dateTime)) throw Error('Choose a valid future appointment and each option.');
  if (!['new','existing'].includes(kind)) throw Error('Invalid booking type.');
  return {id:random.randomUUID(),owner:Array.from(random.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join(''),kind,speciality:fields.speciality,doctor:fields.doctor,dateTime:fields.dateTime,communication:fields.communication,status:'booked',payment:'unpaid'};
}
export function readBookings(storage=localStorage) {
  try {const records=JSON.parse(storage.getItem(key)||'[]');return Array.isArray(records)?records:[];}catch{return [];}
}
export function saveBooking(record,storage=localStorage) {
  const all=readBookings(storage); const old=all.findIndex(x=>x.id===record.id);
  if(old>=0) all[old]=record;else {if(all.length>=50)throw Error('Demo limit reached. Reset the example bookings first.');all.push(record);}
  storage.setItem(key,JSON.stringify(all));return record;
}
export function resetBookings(storage=localStorage){storage.removeItem(key);}
export function changeBooking(record,action,dateTime) {
  if(record.status==='cancelled'||!future(record.dateTime)) throw Error('Only upcoming bookings can be changed.');
  if(action==='cancel')return {...record,status:'cancelled'};
  if(action==='reschedule'&&future(dateTime))return {...record,dateTime};
  throw Error('Choose a valid future date and time.');
}

// Hosted routes and booking mutations require the fictional sign-in session.
// The storage is intentionally browser-local; this is not a real account database.
import {assertDemoSession} from './demoSession.js';
export function readSignedInBookings(storage=localStorage,session=sessionStorage) {
  assertDemoSession(session);return readBookings(storage);
}
export function saveSignedInBooking(record,storage=localStorage,session=sessionStorage) {
  assertDemoSession(session);return saveBooking(record,storage);
}
export function resetSignedInBookings(storage=localStorage,session=sessionStorage) {
  assertDemoSession(session);resetBookings(storage);
}
