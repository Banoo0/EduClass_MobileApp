import * as N from 'expo-notifications';
import { Platform, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../core/firebase';

N.setNotificationHandler({handleNotification: async()=>({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:true,shouldSetBadge:false})});
const reminderChannel='educlass-reminders-v2';
const chatChannel='educlass-chat';
const disabledKey=uid=>`educlass:notifications:disabled:${uid}`;
let queue=Promise.resolve(), blockedUid=null;
const serial=fn=>{const result=queue.catch(()=>{}).then(fn);queue=result.catch(()=>{});return result;};
const currentUid=()=>auth.currentUser?.uid;
async function prepare(channel,request=false){
  if(Platform.OS==='android') await N.setNotificationChannelAsync(channel,{name:channel===chatChannel?'Pesan EduClass':'Pengingat EduClass',importance:N.AndroidImportance.HIGH,sound:'default'});
  let p=await N.getPermissionsAsync();
  if(!p.granted&&request)p=await N.requestPermissionsAsync();
  if(!p.granted&&request)throw new Error('Izin notifikasi belum diberikan. Aktifkan notifikasi EduClass di pengaturan HP.');
  return p.granted;
}
const trigger=(date,channel)=>({type:N.SchedulableTriggerInputTypes.DATE,date:new Date(date),...(Platform.OS==='android'?{channelId:channel}:{})});
const isReminder=x=>x.content.data?.educlassReminder===true;
async function reconcile(reminders,uid){
  const desired=new Map(reminders.filter(r=>Number.isFinite(+new Date(r.date))&&+new Date(r.date)>Date.now()).sort((a,b)=>+new Date(a.date)-+new Date(b.date)).slice(0,60).map(r=>[r.id,{...r,at:+new Date(r.date)}]));
  const all=await N.getAllScheduledNotificationsAsync();
  const kept=new Set();
  for(const x of all.filter(isReminder)){
    const d=x.content.data||{}, r=desired.get(d.reminderId);
    if(d.uid===uid&&r&&Number(d.at)===r.at&&x.content.title===r.title&&x.content.body===r.body&&!kept.has(r.id))kept.add(r.id);
    else await N.cancelScheduledNotificationAsync(x.identifier);
  }
  for(const r of desired.values()){
    if(kept.has(r.id)||r.at<=Date.now())continue;
    if(currentUid()!==uid||blockedUid===uid)break;
    await N.scheduleNotificationAsync({content:{title:r.title,body:r.body,sound:'default',data:{educlassReminder:true,uid,reminderId:r.id,at:r.at}},trigger:trigger(r.at,reminderChannel)});
    kept.add(r.id);
  }
  return kept.size;
}
export function syncDeviceReminders(reminders){
  const uid=currentUid();
  return serial(async()=>{if(!uid||currentUid()!==uid)throw new Error('Login kembali.');await prepare(reminderChannel,true);await AsyncStorage.removeItem(disabledKey(uid));blockedUid=null;return reconcile(reminders,uid);});
}
export function autoSyncDeviceReminders(reminders,uid){
  return serial(async()=>{if(!uid||currentUid()!==uid||blockedUid===uid||await AsyncStorage.getItem(disabledKey(uid))==='1')return 0;if(!await prepare(reminderChannel))return 0;return reconcile(reminders,uid);});
}
export function resumeDeviceNotifications(uid){if(blockedUid===uid)blockedUid=null;}
async function cancelReminders(){const all=await N.getAllScheduledNotificationsAsync();await Promise.all(all.filter(x=>isReminder(x)||x.content.data?.educlassChat===true).map(x=>N.cancelScheduledNotificationAsync(x.identifier)));}
export function clearDeviceReminders(){const uid=currentUid();blockedUid=uid;return serial(cancelReminders);}
export function disableDeviceReminders(){const uid=currentUid();blockedUid=uid;return serial(async()=>{if(uid)await AsyncStorage.setItem(disabledKey(uid),'1');await cancelReminders();});}
export function notifyIncomingChat({uid,name}){
  return serial(async()=>{if(!uid||currentUid()!==uid||blockedUid===uid||AppState.currentState!=='active'||await AsyncStorage.getItem(disabledKey(uid))==='1')return;if(!await prepare(chatChannel))return;if(currentUid()!==uid||blockedUid===uid||AppState.currentState!=='active')return;
    await N.scheduleNotificationAsync({content:{title:`Pesan baru dari ${name||'EduClass'}`,body:'Buka EduClass untuk membaca pesan.',sound:'default',data:{educlassChat:true,uid}},trigger:Platform.OS==='android'?{channelId:chatChannel}:null});
  });
}
export function testDeviceReminder(){return serial(async()=>{await prepare(reminderChannel,true);return N.scheduleNotificationAsync({content:{title:'Tes EduClass',body:'Notifikasi lokal berhasil diterima.',sound:'default'},trigger:trigger(Date.now()+15000,reminderChannel)});});}
