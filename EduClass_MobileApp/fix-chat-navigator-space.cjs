const fs = require('node:fs');
const path = require('node:path');
const root = process.cwd();
const file = path.join(root, 'src', 'navigation', 'RootNavigator.js');
try {
  if (!fs.existsSync(path.join(root, 'package.json')) || !fs.existsSync(file)) {
    throw new Error('Jalankan dari folder utama EduClass yang berisi package.json dan src.');
  }
  const before = fs.readFileSync(file, 'utf8');
  const newline = before.includes('\r\n') ? '\r\n' : '\n';
  // A literal space between JSX siblings is a text child, not a Screen.
  let count = 0;
  const after = before.replace(/(<Stack\.Screen\b[^<>]*?\/>)[ \t]+(?=<Stack\.Screen\b)/g, (_, screen) => {
    count++;
    return screen + newline + '        ';
  });
  if (!count) {
    console.log('Pola spasi dari patch lama tidak ditemukan. File tidak diubah. Jika error masih muncul, kirim isi RootNavigator.js.');
    process.exitCode = 1;
  } else {
    const backup = path.join(root, '..', 'RootNavigator.before-space-fix-' + new Date().toISOString().replace(/[:.]/g, '-') + '.js.bak');
    fs.copyFileSync(file, backup);
    fs.writeFileSync(file, after, 'utf8');
    console.log('OK: ' + count + ' spasi JSX bermasalah diperbaiki.');
    console.log('Backup: ' + backup);
    console.log('Jalankan ulang Expo: npx expo start -c');
  }
} catch (error) {
  console.error('Fix dihentikan: ' + error.message);
  process.exitCode = 1;
}
