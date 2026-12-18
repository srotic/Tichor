// Production Discovery Lab gate. Reuse the existing Tichor account session.
// Static lesson source is public on GitHub Pages; this is a UI access gate,
// not protection for private data. Never use this as a database authorization check.
import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from './public-config.js';
const key='tichor-auth-session';
const client=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{storage:window.localStorage,storageKey:key,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
const redirect=()=>location.replace('/chat.html');
const status=document.getElementById('gate-status');
let checkedId=null,pending=null,redirecting=false;
function signIn(){if(!redirecting){redirecting=true;redirect()}}
async function getVerifiedUser(){
 const {data:sessionData,error:sessionError}=await client.auth.getSession();
 if(sessionError)throw sessionError;
 if(!sessionData?.session)return null;
 const {data,error}=await client.auth.getUser();
 if(error){
  if(error.name==='AuthSessionMissingError'||error.status===401||error.status===403)return null;
  throw error;
 }
 const u=data?.user;
 return u&&!u.is_anonymous?u:null;
}
function verifyAgain(){
 if(redirecting)return Promise.resolve(false);
 if(pending)return pending;
 pending=(async()=>{
  try{
   const u=await getVerifiedUser();
   if(!u||u.id!==checkedId){signIn();return false}
   return true;
  }catch{signIn();return false}
  finally{pending=null}
 })();
 return pending;
}
async function enter(){
 const payload=document.getElementById('tichor-protected-page');
 if(!payload){signIn();return}
 try{
  const u=await getVerifiedUser();
  if(!u){signIn();return}
  checkedId=u.id;
  const html=JSON.parse(payload.textContent);
  if(typeof html!=='string'||!html.trim())throw Error('Lesson content is unavailable');
  // Mount original page only after the existing production account is verified.
  document.open();document.write(html);document.close();
  // Install listeners after document.open(), which clears previous document listeners.
  client.auth.onAuthStateChange((event,session)=>{
   if(event==='SIGNED_OUT'||(session?.user&&session.user.id!==checkedId)){signIn();return}
   if(event==='SIGNED_IN'||event==='TOKEN_REFRESHED'||event==='USER_UPDATED')setTimeout(verifyAgain,0);
  });
  window.addEventListener('storage',e=>{if(e.key===key){if(e.newValue===null)signIn();else verifyAgain()}});
  window.addEventListener('pageshow',verifyAgain);
  window.addEventListener('focus',verifyAgain);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)verifyAgain()});
  setInterval(()=>{if(!document.hidden)verifyAgain()},60000);
 }catch(e){
  if(status?.isConnected)status.textContent='Unable to verify your Tichor account. Sign in or retry when your connection is available.';
  else signIn();
 }
}
enter();
