// Web deliberately uses in-app indicators; do not import native notifications.
export async function syncDeviceReminders(){throw new Error('Notifikasi perangkat hanya tersedia di aplikasi HP native.');}
export async function clearDeviceReminders(){}
export async function disableDeviceReminders(){}
export async function autoSyncDeviceReminders(){return 0;}
export function resumeDeviceNotifications(){}
export async function notifyIncomingChat(){}
export async function testDeviceReminder(){throw new Error('Tes tersedia di aplikasi HP native.');}
