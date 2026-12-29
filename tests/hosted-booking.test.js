import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeBooking,readBookings,saveBooking,changeBooking,resetBookings,isHostedDemo} from '../src/lib/hostedDemo.js';
const future=()=>new Date(Date.now()+86400000).toISOString();
const fields=()=>({speciality:'Cardiology',doctor:'Example clinician A',communication:'video',dateTime:future(),name:'private fictional data'});
function storage(){let data={};return {getItem:k=>data[k],setItem:(k,v)=>data[k]=v,removeItem:k=>delete data[k]};}
test('hosted path distinguishes loopback from deployment',()=>{assert.equal(isHostedDemo('localhost'),false);assert.equal(isHostedDemo('example.vercel.app'),true);});
test('fictional booking persists and ignores names or medical data',()=>{const store=storage(),a=makeBooking(fields());saveBooking(a,store);assert.equal(readBookings(store)[0].id,a.id);assert.equal(a.owner.length,64);assert.equal('name' in a,false);assert.equal(a.payment,'unpaid');resetBookings(store);assert.deepEqual(readBookings(store),[]);});
test('rejects invalid clinician and previous dates',()=>{assert.throws(()=>makeBooking({...fields(),doctor:'real name'}));assert.throws(()=>makeBooking({...fields(),dateTime:'2020-01-01'}));});
test('rescheduling and cancellation preserve payment state',()=>{const a={...makeBooking(fields()),payment:'stripe-test-paid'};const b=changeBooking(a,'reschedule',new Date(Date.now()+172800000).toISOString());assert.equal(b.payment,'stripe-test-paid');const c=changeBooking(b,'cancel');assert.equal(c.status,'cancelled');assert.equal(c.payment,'stripe-test-paid');assert.throws(()=>changeBooking(c,'reschedule',future()));});
