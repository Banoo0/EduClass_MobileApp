const fs = require('node:fs');
const path = require('node:path');
const root = process.cwd();
const files = [
  'src/navigation/RootNavigator.js',
  'src/navigation/StudentTabs.js',
  'src/navigation/TeacherTabs.js',
  'src/screens/shared/PrivateChatScreen.js',
];
function assert(ok, message) { if (!ok) throw new Error(message); }
function transform(file, text) {
  if (file.endsWith('/RootNavigator.js')) {
    const direct = /<Stack\.Screen\s+name=["']ChatLangsung["']\s+component=\{PrivateChatScreen\}\s*\/>/g;
    const match = [...text.matchAll(direct)];
    assert(match.length === 1, file + ': route ChatLangsung tidak ditemukan secara unik.');
    if (/<Stack\.Screen\s+name=["']ChatPribadi["']\s+component=\{PrivateChatScreen\}\s*\/>/.test(text)) return text;
    assert(!/name\s*=\s*["']ChatPribadi["']/.test(text), file + ': route ChatPribadi sudah ada dengan konfigurasi lain.');
    return text.replace(direct, '$& <Stack.Screen name="ChatPribadi" component={PrivateChatScreen} />');
  }
  if (file.endsWith('/StudentTabs.js') || file.endsWith('/TeacherTabs.js')) {
    // Removing the child registration makes the existing navigate('ChatPribadi')
    // action bubble to RootNavigator; no class or dashboard screen is replaced.
    const nested = /^[\t ]*<(?:KelasStack|ClassStack)\.Screen\s+name=["']ChatPribadi["']\s+component=\{PrivateChatScreen\}\s*\/>[\t ]*(?:\r?\n|$)/gm;
    const matches = [...text.matchAll(nested)];
    assert(matches.length <= 1, file + ': lebih dari satu route chat.');
    const result = text.replace(nested, '');
    assert(!/name\s*=\s*["']ChatPribadi["']/.test(result), file + ': route chat memakai bentuk lain.');
    return result.replace(/^import PrivateChatScreen from ['"]\.\.\/screens\/shared\/PrivateChatScreen['"];?[\t ]*\r?\n/m, '');
  }
  if (file.endsWith('/PrivateChatScreen.js')) {
    const old = /<FloatingSafeAreaView\s+style=\{s\.safe\}\s+edges=\{\[['"]top['"]\]\}\s*>/g;
    const updated = /<SafeAreaView\s+style=\{s\.safe\}\s+edges=\{\[['"]top['"],\s*['"]bottom['"],\s*['"]left['"],\s*['"]right['"]\]\}\s*>/;
    if (updated.test(text)) return text;
    assert(/import\s*\{\s*SafeAreaView\s*\}\s*from\s*['"]react-native-safe-area-context['"]/.test(text), file + ': import SafeAreaView tidak ditemukan.');
    assert([...text.matchAll(old)].length === 1 && (text.match(/<\/FloatingSafeAreaView>/g)||[]).length === 1, file + ': struktur safe area berbeda.');
    return text.replace(old, '<SafeAreaView style={s.safe} edges={[\'top\', \'bottom\', \'left\', \'right\']}>')
      .replace('</FloatingSafeAreaView>', '</SafeAreaView>')
      .replace(/^import \{ FloatingSafeAreaView \} from ['"]\.\.\/\.\.\/components\/FloatingTabBar['"];?[\t ]*\r?\n/m, '');
  }
  return text;
}
try {
  assert(fs.existsSync(path.join(root, 'package.json')), 'Jalankan dari folder utama EduClass (ada package.json).');
  const edits = files.map(file => {
    const full = path.join(root, file);
    assert(fs.existsSync(full), 'File tidak ditemukan: ' + file);
    const before = fs.readFileSync(full, 'utf8');
    return { file, full, before, after: transform(file, before) };
  }).filter(e => e.before !== e.after);
  if (!edits.length) { console.log('Patch sudah terpasang.'); process.exit(0); }
  const backup = path.join(root, '..', 'EduClass_Chat_Backup_' + new Date().toISOString().replace(/[:.]/g, '-'));
  for (const e of edits) {
    const destination = path.join(backup, e.file);
    fs.mkdirSync(path.dirname(destination), {recursive: true});
    fs.writeFileSync(destination, e.before);
  }
  const written = [];
  try {
    for (const e of edits) { written.push(e); fs.writeFileSync(e.full, e.after); console.log('OK: ' + e.file); }
  } catch (error) {
    for (const e of written) fs.writeFileSync(e.full, e.before);
    throw error;
  }
  console.log('Patch berhasil diterapkan. Backup: ' + backup);
} catch (error) {
  console.error('Patch dihentikan: ' + error.message);
  process.exitCode = 1;
}
