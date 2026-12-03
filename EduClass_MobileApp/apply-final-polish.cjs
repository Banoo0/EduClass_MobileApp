const fs = require('node:fs');
const path = require('node:path');
const root = process.cwd();
const base = 'src/';
const edits = new Map();
const skipped = [];
const marker = '// EduClass final polish v1';
function requireOne(text, re, label, replacement) {
  const regex = typeof re === 'string' ? new RegExp(re.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g') : new RegExp(re.source, [...new Set((re.flags+'g').split(''))].join(''));
  const matches = [...text.matchAll(regex)];
  if (matches.length !== 1) throw new Error(`${label}: pola ditemukan ${matches.length} kali (harus 1).`);
  return text.replace(regex, replacement);
}
function stage(file, transform, optional = false) {
  try {
    const full = path.join(root, file);
    const raw = fs.readFileSync(full, 'utf8');
    if (raw.includes(marker)) { console.log('Sudah terpasang: '+file); return; }
    const before = raw.replace(/\r\n/g, '\n');
    let after = transform(before);
    if (after === before) return;
    after = marker+'\n'+after;
    edits.set(file,{before:raw,after});
  } catch (e) {
    if (!optional) throw e;
    skipped.push(`${file}: ${e.message}`);
  }
}
const importUI = (names) => `import { ${names} } from '../../components/FinalPolishUI';\n`;
function mainScreen(text, opts) {
  const {refresh, variant, spinner, refreshing = 'refreshing || loading'} = opts;
  if (!text.includes('RefreshControl') || !text.includes('onRefresh={'+refresh+'}')) throw new Error('Handler refresh berbeda; tidak ditimpa.');
  text = requireOne(text, /<DashboardHeader\b[\s\S]*?\/>/, 'DashboardHeader', m => `${m}\n      <ScreenStatus onRefresh={${refresh}} refreshing={${refreshing}} />`);
  text = requireOne(text, spinner, 'loading skeleton', `<ScreenSkeleton variant="${variant}" />`);
  return importUI('ScreenSkeleton, ScreenStatus')+text;
}
function addAsset(file, name) {
  const full=path.join(root,file);
  const after=fs.readFileSync(path.join(__dirname,'payload',name),'utf8');
  const before=fs.existsSync(full)?fs.readFileSync(full,'utf8'):null;
  if (before !== null && before !== after) throw new Error('File baru sudah ada dengan isi berbeda: '+file);
  if (before !== after) edits.set(file,{before,after});
}
try {
  if (!fs.existsSync(path.join(root,'package.json'))) throw new Error('Jalankan dari folder utama EduClass (ada package.json).');
  if (!fs.existsSync(path.join(root,'node_modules','expo-network','package.json'))) throw new Error('Install dulu: npx expo install expo-network');
  addAsset(base+'components/FinalPolishUI.js','FinalPolishUI.js');
  addAsset(base+'components/ChatPolish.js','ChatPolish.js');
  stage(base+'context/UnreadContext.js', t => {
    t=requireOne(t, /const markChat=useCallback\(/, 'markChat', `const getUnreadIds = useCallback((classId, studentId, messages) => {
  if (!read) return [];
  const ids = new Set(read.chat[\`${'${classId}_${studentId}'}\`] || []);
  return messages.filter(m => m.sender_id !== uid && stamp(m) > 0 && !ids.has(m.id)).map(m => m.id);
 }, [read,uid]);\n const markChat=useCallback(`);
    return requireOne(t, 'readReady:!!read,markChat,','UnreadContext export','readReady:!!read,getUnreadIds,markChat,');
  });
  stage(base+'screens/shared/PrivateChatScreen.js', t => {
    if (!/<SafeAreaView\s+style=\{s\.safe\}\s+edges=\{\[[^\]]*['"]bottom['"][^\]]*\]\}>/.test(t)) throw new Error('Safe area chat belum sesuai patch fullscreen. Terapkan perbaikan chat sebelumnya dulu.');
    t=importUI('ScreenStatus, ScreenSkeleton, ActionToast, useOffline')+`import { messageDate, dayKey, dateTitle, MessageDivider, MessageMeta } from '../../components/ChatPolish';\n`+t;
    t=requireOne(t,'const {markChat,readReady}=useUnread();','useUnread',`const {markChat,readReady,getUnreadIds}=useUnread();
  const offline = useOffline();
  const [loadedChatKey,setLoadedChatKey] = useState(null);
  const [unreadMarker,setUnreadMarker] = useState(null);
  const [chatFeedback,setChatFeedback] = useState(null);
  const markerKey = useRef(null);`);
    t=requireOne(t,/useEffect\(\(\)=>\{if\(focused&&ready&&readReady&&classId&&studentId\)markChat\(classId,studentId,rows\);\},\[focused,ready,readReady,classId,studentId,rows,markChat\]\);/,'mark read effect',`useEffect(() => {
    const key = \`${'${classId}_${studentId}'}\`;
    if (!focused || !ready || !readReady || !classId || !studentId || loadedChatKey !== key) return;
    if (rows.length && markerKey.current !== key) {
      const ids = getUnreadIds(classId,studentId,rows);
      markerKey.current = key;
      setUnreadMarker(ids.length ? { key, id: ids[ids.length-1], count: ids.length } : null);
    }
    markChat(classId,studentId,rows);
  }, [focused,ready,readReady,classId,studentId,rows,loadedChatKey,getUnreadIds,markChat]);`);
    t=requireOne(t,'setFocused(true);','focus reset',`setFocused(true);\n    markerKey.current = null;\n    setUnreadMarker(null);\n    setChatFeedback(null);\n    setLoadedChatKey(null);`);
    t=requireOne(t,/setRows\(\[\]\);\s*setReady\(false\);\s*if \(!focused \|\| !klass \|\| !studentId \|\| !classId\) return;/,'chat subscription reset',`setRows([]);\n    setReady(false);\n    setLoadedChatKey(null);\n    if (!focused || !klass || !studentId || !classId) return;`);
    t=requireOne(t,'return onSnapshot(q, snap => {','snapshot metadata','return onSnapshot(q, { includeMetadataChanges: true }, snap => {');
    t=requireOne(t,'pending: d.metadata.hasPendingWrites','message status','pending: d.metadata.hasPendingWrites, confirmed: !d.metadata.hasPendingWrites && !d.metadata.fromCache');
    t=requireOne(t,'setReady(true);','snapshot ready',`setLoadedChatKey(\`${'${classId}_${studentId}'}\`);\n      setReady(true);`);
    t=requireOne(t,'if (!ready || !isi || !studentId || lock.current) return;','send guard','if (offline || !ready || !isi || !studentId || lock.current) return;');
    t=requireOne(t,"setError(e.message || 'Pesan gagal dikirim.');",'send feedback',`setError(e.message || 'Pesan gagal dikirim.');\n      setChatFeedback({ text: 'Pesan gagal dikirim. Coba kembali.', tone: 'error' });`);
    t=requireOne(t,'{error ? <Text style={s.error}>{error}</Text> : null}','chat status banner',`<ScreenStatus />\n        {error ? <Text style={s.error}>{error}</Text> : null}\n        {chatFeedback ? <View style={{paddingHorizontal:12}}><ActionToast message={chatFeedback} /></View> : null}`);
    t=requireOne(t,'<ActivityIndicator style={s.loading} color={colors.primary} />','chat initial skeleton','<View style={{padding:16}}><ScreenSkeleton variant="inbox" count={3} /></View>');
    t=requireOne(t,'{!ready && !error ? <ActivityIndicator style={s.subLoading} color={colors.primary} /> : null}','chat message skeleton','{!ready && !error ? <View style={{paddingHorizontal:16}}><ScreenSkeleton variant="inbox" count={2} /></View> : null}');
    t=requireOne(t,/renderItem=\{\(\{ item \}\) => \{\s*const mine = item\.sender_id === uid;[\s\S]*?\n\s*\}\}\n\s*\/>/,'message renderer',`renderItem={({ item, index }) => {
                const mine = item.sender_id === uid;
                const date = messageDate(item.created_at);
                const older = messageDate(rows[index+1]?.created_at);
                const showDate = !!date && dayKey(date) !== dayKey(older);
                const showUnread = unreadMarker?.key === \`${'${classId}_${studentId}'}\` && unreadMarker?.id === item.id;
                return (
                  <View>
                    {showDate ? <MessageDivider title={dateTitle(date)} /> : null}
                    {showUnread ? <MessageDivider unread title={\`${'${unreadMarker.count}'} pesan baru saat dibuka\`} /> : null}
                    <View style={[s.bubble, mine ? s.mine : s.other]}>
                      <Text style={s.message}>{item.isi}</Text>
                      <MessageMeta date={date} mine={mine} pending={item.pending} confirmed={item.confirmed} />
                    </View>
                  </View>
                );
              }}\n            />`);
    // Preserve keyboard auto-grow and safe area. Only disable send when offline.
    t=requireOne(t,'disabled={!ready || !draft.trim() || sending}','send disabled','disabled={offline || !ready || !draft.trim() || sending}');
    t=requireOne(t,'(!ready || !draft.trim() || sending) && s.sendDisabled','send style','(offline || !ready || !draft.trim() || sending) && s.sendDisabled');
    return t;
  });
  stage(base+'components/UnreadBadge.js',t=>{
    return requireOne(t,/const value = normalizeCount\(count\);\s*if \(!value && variant !== 'dot'\) return null;\s*const \{ colors \} = useAppTheme\(\);/,'badge hook order',`const { colors } = useAppTheme();\n  const value = normalizeCount(count);\n  if (!value) return null;`);
  },true);
  stage(base+'screens/shared/ChatInboxScreen.js',t=>{
    t=requireOne(t, /<ActivityIndicator color=\{colors\.primary\} style=\{\{ marginTop: 12 \}\} \/>/,'inbox skeleton','<View style={{padding:16}}><ScreenSkeleton variant="inbox" /></View>');
    t=requireOne(t,'{error ? <Text style={s.error}>{error}</Text> : null}','inbox status','<ScreenStatus />\n      {error ? <Text style={s.error}>{error}</Text> : null}');
    return importUI('ScreenSkeleton, ScreenStatus')+t;
  },true);
  for (const role of ['student','teacher']) stage(base+`screens/${role}/BerandaScreen.js`,t=>{
    t=mainScreen(t,{refresh:'onRefresh',variant:'dashboard',spinner:/<View style=\{styles\.center\}>\s*<ActivityIndicator color=\{colors\.primary\} size="large" \/>\s*<\/View>/});
    return requireOne(t,/setRefreshing\(true\);\s*await load\(\);\s*setRefreshing\(false\);/,'dashboard refresh cleanup',`setRefreshing(true);\n    try { await load(); } catch (e) { setError(e.message || 'Gagal memperbarui Beranda.'); } finally { setRefreshing(false); }`);
  },true);
  stage(base+'screens/student/TugasScreen.js',t=>mainScreen(t,{refresh:'() => load(true)',variant:'list',spinner:/<ActivityIndicator color=\{colors\.primary\} style=\{styles\.loading\} \/>/}),true);
  stage(base+'screens/teacher/KelolaTugasScreen.js',t=>{
    t=mainScreen(t,{refresh:'() => load(true)',variant:'list',spinner:/<ActivityIndicator color=\{colors\.primary\} style=\{styles\.loading\} \/>/});
    t=t.replace('import { ScreenSkeleton, ScreenStatus }','import { ScreenSkeleton, ScreenStatus, ActionToast }');
    t=requireOne(t,"const [error, setError] = useState('');",'task feedback state',"const [error, setError] = useState(''); const [polishFeedback,setPolishFeedback] = useState(null);");
    t=requireOne(t,"if (res.error) { setError(res.error.message); return; } setJudul('');",'task create feedback',"if (res.error) { setError(res.error.message); setPolishFeedback({text:'Tugas gagal disimpan.',tone:'error'}); return; } setPolishFeedback({text:publish?'Tugas berhasil diterbitkan.':'Draft berhasil disimpan.'}); setJudul('');");
    t=requireOne(t,'if (res.error) setError(res.error.message); else await load(true);','task toggle feedback',"if (res.error) { setError(res.error.message); setPolishFeedback({text:'Status tugas gagal diubah.',tone:'error'}); } else { setPolishFeedback({text:item.status === 'terbit'?'Tugas dinonaktifkan.':'Tugas diterbitkan.'}); await load(true); }");
    return requireOne(t,'<FormAlert message={error} />','task toast','<ActionToast message={polishFeedback} />\n      <FormAlert message={error} />');
  },true);
  for (const [role,name] of [['student','KelasScreen'],['teacher','KelolaKelasScreen']]) stage(base+`screens/${role}/${name}.js`,t=>mainScreen(t,{refresh:'() => loadClasses(true)',variant:'list',spinner:/<View style=\{styles\.loading\}>\s*<ActivityIndicator\b[^>]*\/>\s*<Text style=\{styles\.loadingText\}>[\s\S]*?<\/Text>\s*<\/View>/}),true);
  stage(base+'screens/student/JadwalScreen.js',t=>mainScreen(t,{refresh:'refreshAll',refreshing:'refreshing || assignmentLoading || loading',variant:'list',spinner:/<View style=\{styles\.loading\}>\s*<ActivityIndicator\b[^>]*\/>\s*<\/View>/}),true);
  stage(base+'screens/teacher/JadwalScreen.js',t=>mainScreen(t,{refresh:'() => loadMeetings(true)',variant:'list',spinner:/<ActivityIndicator style=\{\{ padding: 28 \}\} color=\{colors\.primary\} \/>/}),true);
  stage(base+'screens/shared/AccountProfile.js',t=>{
    t=requireOne(t,'{notice?<Text style={s.notice}>{notice}</Text>:null}','profile success feedback','<ActionToast message={notice} />');
    return importUI('ActionToast')+t;
  },true);
  const backup = path.join(root,'..','EduClass_Final_Polish_Backup_'+new Date().toISOString().replace(/[:.]/g,'-'));
  if (edits.size) {
    for (const [file,e] of edits) {
      if (e.before === null) continue;
      const p = path.join(backup,file); fs.mkdirSync(path.dirname(p),{recursive:true}); fs.writeFileSync(p,e.before);
    }
    const written=[];
    try {
      for (const [file,e] of edits) {
        const p=path.join(root,file); fs.mkdirSync(path.dirname(p),{recursive:true}); written.push([p,e]); fs.writeFileSync(p,e.after); console.log('OK: '+file);
      }
    } catch(e) { for(const [p,v] of written.reverse()) { if(v.before===null)fs.rmSync(p,{force:true});else fs.writeFileSync(p,v.before); } throw e; }
    fs.mkdirSync(backup,{recursive:true});fs.writeFileSync(path.join(backup,'new-files.json'),JSON.stringify([...edits].filter(([,e])=>e.before===null).map(([f])=>f),null,2));
    console.log('Backup: '+backup);
  }
  for(const s of skipped) console.warn('DILEWATI (kode berbeda): '+s);
  console.log(`Selesai: ${edits.size} file diubah, ${skipped.length} dilewati.`);
} catch (e) {console.error('Patch dihentikan sebelum pemasangan: '+e.message); process.exitCode=1;}
