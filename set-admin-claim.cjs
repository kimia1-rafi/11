// Jalankan sekali di komputer tepercaya setelah membuat satu akun Admin di Firebase Authentication.
// GOOGLE_APPLICATION_CREDENTIALS=/path/service-account.json node set-admin-claim.cjs UID_ADMIN
// Jangan commit service-account JSON atau kredensial server ke GitHub.
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const uid=process.argv[2], initialPassword='usahajaya';
if(!uid){console.error('Pakai: node set-admin-claim.cjs UID_ADMIN');process.exit(1);}
initializeApp({credential:applicationDefault()});
const auth=getAuth(), db=getFirestore();
(async()=>{try{
  const user=await auth.getUser(uid);
  await auth.setCustomUserClaims(uid,{...(user.customClaims||{}),admin:true});
  await db.doc(`users/${uid}`).set({name:user.displayName||'Administrator',role:'admin',createdAt:new Date()},{merge:true});
  const salt=crypto.randomBytes(16).toString('hex'), hash=await scrypt(initialPassword,salt,64);
  await db.doc('adminConfig/auth').set({uid,salt,passwordHash:hash.toString('hex'),updatedAt:new Date()});
  console.log('Login Admin siap. Tombol Admin meminta password saja. Password awal: usahajaya');
  console.log('Setelah masuk, password dapat diganti dari Dashboard Admin > Pengaturan.');
  console.log('Logout lalu login kembali jika akun Admin sebelumnya sedang aktif.');
}catch(err){console.error('Gagal menyiapkan Admin:',err.message);process.exitCode=1;}})();
