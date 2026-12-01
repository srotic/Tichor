import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from './public-config.js';
const key='tichor-v3-staging-auth-session';
const client=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{storageKey:key,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
const redirect=()=>location.replace('/chat.html');
let verifiedId=null,busy=false;
async function verify(){if(busy)return;busy=true;try{const {data,error}=await client.auth.getUser();if(error||!data.user||data.user.is_anonymous||verifiedId&&verifiedId!==data.user.id){redirect();return false}verifiedId=data.user.id;return true}catch{return false}finally{busy=false}}
const payload=document.getElementById('tichor-protected-page');
if(payload){if(await verify()){const html=JSON.parse(payload.textContent);document.open();document.write(html.replace(/<\/head>/i,'<script type="module" src="/discovery-auth.js"><'+'/script></head>'));document.close()}else{document.getElementById('gate-status').textContent='Unable to verify your session. Sign in or retry.'}}
else{if(!(await verify()))redirect();client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||(session&&verifiedId&&session.user.id!==verifiedId))redirect()});window.addEventListener('storage',e=>{if(e.key===key&&e.newValue===null)redirect()});window.addEventListener('pageshow',()=>{verify().then(ok=>{if(ok===false)redirect()})});document.addEventListener('visibilitychange',()=>{if(!document.hidden)verify().then(ok=>{if(ok===false)redirect()})});setInterval(()=>verify().then(ok=>{if(ok===false)redirect()}),60000)}
