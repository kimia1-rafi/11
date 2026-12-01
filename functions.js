const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
initializeApp();
const db = getFirestore();
const signed = (r) => { if (!r.auth) throw new HttpsError('unauthenticated','Silakan login terlebih dahulu.'); return r.auth.uid; };
const adminOnly = (r) => { const uid=signed(r); if(r.auth.token.admin!==true) throw new HttpsError('permission-denied','Akses Admin diperlukan.'); return uid; };

// Login Admin hanya memakai password. Password disimpan sebagai hash + salt di dokumen server-only.
exports.adminLogin = onCall(async request => {
  const password=String(request.data?.password||'');
  if(!password) throw new HttpsError('invalid-argument','Masukkan password Admin.');
  const ref=db.doc('adminConfig/auth'), snap=await ref.get();
  if(!snap.exists) throw new HttpsError('failed-precondition','Login Admin belum disiapkan. Jalankan set-admin-claim.cjs terlebih dahulu.');
  const cfg=snap.data();
  const candidate=await scrypt(password,cfg.salt,64);
  const expected=Buffer.from(cfg.passwordHash,'hex');
  if(candidate.length!==expected.length||!crypto.timingSafeEqual(candidate,expected)) throw new HttpsError('permission-denied','Password Admin salah.');
  try {
    await getAuth().getUser(cfg.uid);
    const token=await getAuth().createCustomToken(cfg.uid,{admin:true});
    return {token};
  } catch (error) {
    console.error('adminLogin: gagal membuat custom token', error);
    throw new HttpsError('failed-precondition','Server belum memiliki izin untuk membuat token login Admin. Minta administrator Firebase memberi role Service Account Token Creator pada akun layanan runtime Functions, lalu deploy ulang.');
  }
});
exports.adminChangePassword = onCall(async request => {
  const uid=adminOnly(request);
  const currentPassword=String(request.data?.currentPassword||''), newPassword=String(request.data?.newPassword||'');
  if(newPassword.length<8) throw new HttpsError('invalid-argument','Password baru minimal 8 karakter.');
  const ref=db.doc('adminConfig/auth'), snap=await ref.get();
  if(!snap.exists||snap.data().uid!==uid) throw new HttpsError('permission-denied','Akun Admin tidak cocok.');
  const cfg=snap.data(), candidate=await scrypt(currentPassword,cfg.salt,64), expected=Buffer.from(cfg.passwordHash,'hex');
  if(candidate.length!==expected.length||!crypto.timingSafeEqual(candidate,expected)) throw new HttpsError('permission-denied','Password saat ini salah.');
  const salt=crypto.randomBytes(16).toString('hex'), hash=await scrypt(newPassword,salt,64);
  await ref.set({uid,salt,passwordHash:hash.toString('hex'),updatedAt:FieldValue.serverTimestamp()},{merge:true});
  return {updated:true};
});

function normalize(v){ return String(v??'').trim().toUpperCase().split(',').map(x=>x.trim()).filter(Boolean).sort().join(','); }
function grade(q, answer){
  const type=String(q.type||'Pilihan Ganda Sederhana');
  if(type==='Pilihan Ganda Kompleks Kategori'){
    const expected=String(q.key||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean).sort().join(',');
    const actual=(Array.isArray(answer)?answer:String(answer||'').split(',')).map(x=>String(x).trim().toLowerCase()).filter(Boolean).sort().join(',');
    return expected===actual;
  }
  if(type==='Pilihan Ganda Kompleks') return normalize(answer)===normalize(q.key);
  return normalize(answer)===normalize(q.key);
}
exports.checkStudentName = onCall(async request=>{const name=String(request.data?.name||'').trim().toLocaleLowerCase('id-ID').replace(/\s+/g,' ');if(name.length<2)throw new HttpsError('invalid-argument','Nama tidak valid.');const snap=await db.collection('users').where('nameKey','==',name).limit(1).get();return {available:snap.empty};});
exports.listAvailableExams = onCall(async request=>{const uid=signed(request);const p=await db.doc(`users/${uid}`).get();if(!p.exists||p.data().role!=='student')throw new HttpsError('permission-denied','Akun siswa diperlukan.');const data=p.data();if(data.locked===true)return {locked:true,exams:[]};const snap=await db.collection('exams').where('active','==',true).where('classId','==',data.classId).get();return {exams:snap.docs.map(d=>{const x=d.data();return {id:d.id,name:x.name,classId:x.classId,subjectId:x.subjectId,duration:x.duration,active:x.active};})};});
exports.getExamQuestions = onCall(async request => {
  const uid=signed(request); const {examId,token}=request.data||{};
  if(!examId||!token) throw new HttpsError('invalid-argument','Data ujian tidak lengkap.');
  const [profileSnap,examSnap]=await Promise.all([db.doc(`users/${uid}`).get(),db.doc(`exams/${examId}`).get()]);
  if(!profileSnap.exists||!examSnap.exists) throw new HttpsError('not-found','Ujian atau profil tidak ditemukan.');
  const profile=profileSnap.data(), exam=examSnap.data();
  if(profile.role!=='student') throw new HttpsError('permission-denied','Hanya akun siswa yang dapat mengikuti ujian.');
  if(profile.locked===true) throw new HttpsError('permission-denied','Akun ujian sedang dikunci. Hubungi Admin.');
  if(!exam.active||String(exam.token||'')!==String(token).trim()) throw new HttpsError('permission-denied','Token salah atau ujian tidak aktif.');
  if(profile.classId!==exam.classId) throw new HttpsError('permission-denied','Ujian ini bukan untuk kelas akunmu.');
  const now=Date.now(); if(exam.startAt&&now<new Date(exam.startAt).getTime()) throw new HttpsError('failed-precondition','Ujian belum dimulai.');
  if(exam.endAt&&now>new Date(exam.endAt).getTime()) throw new HttpsError('failed-precondition','Jadwal ujian sudah berakhir.');
  const cls=await db.doc(`classes/${exam.classId}`).get(); const className=cls.exists?String(cls.data().name||''):'';
  const snap=await db.collection('questions').where('className','==',className).get();
  let questions=snap.docs.map(d=>({id:d.id,...d.data()}));
  if(exam.questionIds?.length) questions=questions.filter(q=>exam.questionIds.includes(q.id));
  if(!questions.length) throw new HttpsError('failed-precondition','Belum ada soal untuk kelas ini.');
  questions=questions.map(({key,createdAt,...q})=>q);
  return {duration:Number(exam.duration)||60,questions};
});
exports.submitExam = onCall(async request => {
  const uid=signed(request); const {examId,answers={}}=request.data||{};
  if(!examId) throw new HttpsError('invalid-argument','ID ujian tidak ditemukan.');
  const resultRef=db.doc(`results/${uid}_${examId}`);
  const existing=await resultRef.get(); if(existing.exists) return {alreadySubmitted:true};
  const profileSnap=await db.doc(`users/${uid}`).get(), examSnap=await db.doc(`exams/${examId}`).get();
  if(!profileSnap.exists||!examSnap.exists) throw new HttpsError('not-found','Profil atau ujian tidak ditemukan.');
  const profile=profileSnap.data(), exam=examSnap.data();
  if(profile.role!=='student'||profile.locked===true||profile.classId!==exam.classId||!exam.active) throw new HttpsError('permission-denied','Akses ujian tidak valid.');
  if(exam.endAt&&Date.now()>new Date(exam.endAt).getTime()) throw new HttpsError('deadline-exceeded','Waktu ujian telah berakhir.');
  const cls=await db.doc(`classes/${exam.classId}`).get(); const className=cls.exists?String(cls.data().name||''):'';
  const snap=await db.collection('questions').where('className','==',className).get();
  let qs=snap.docs.map(d=>({id:d.id,...d.data()})); if(exam.questionIds?.length) qs=qs.filter(q=>exam.questionIds.includes(q.id));
  if(!qs.length) throw new HttpsError('failed-precondition','Bank soal kosong.');
  const correct=qs.reduce((n,q)=>n+(grade(q,answers[q.id])?1:0),0); const score=Math.round(correct/qs.length*10000)/100;
  await resultRef.create({uid,name:profile.name||'',nisn:profile.nisn||'',className,examId,examName:exam.name||'',score,correct,total:qs.length,createdAt:FieldValue.serverTimestamp()});
  await db.doc(`answerDrafts/${uid}_${examId}`).delete().catch(()=>{});
  return {submitted:true};
});
exports.reportViolation = onCall(async request => {
  const uid=signed(request); const {examId}=request.data||{}; if(!examId) throw new HttpsError('invalid-argument','ID ujian wajib diisi.');
  const userRef=db.doc(`users/${uid}`); let blocked=false, count=0;
  await db.runTransaction(async tx=>{const snap=await tx.get(userRef); if(!snap.exists) throw new HttpsError('not-found','Profil tidak ditemukan.'); const data=snap.data(); count=Number(data.violations||0)+1; const examSnap=await tx.get(db.doc(`exams/${examId}`)); const limit=Number(examSnap.data()?.violationLimit||3); blocked=count>=limit; tx.update(userRef,{violations:count,locked:blocked,lockedAt:blocked?FieldValue.serverTimestamp():null,lastViolationAt:FieldValue.serverTimestamp(),lastViolationExamId:examId});});
  return {count,blocked};
});
exports.adminUnlockStudent = onCall(async request=>{adminOnly(request);const {uid}=request.data||{};if(!uid)throw new HttpsError('invalid-argument','UID siswa wajib diisi.');await db.doc(`users/${uid}`).update({locked:false,violations:0,lockedAt:null,unlockedAt:FieldValue.serverTimestamp()});return {unlocked:true};});
exports.adminSetViolationLimit = onCall(async request=>{adminOnly(request);const {examId,limit}=request.data||{};if(!examId||!Number.isInteger(limit)||limit<1||limit>20)throw new HttpsError('invalid-argument','Batas pelanggaran harus 1–20.');await db.doc(`exams/${examId}`).update({violationLimit:limit});return {saved:true};});
