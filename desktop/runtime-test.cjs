const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const electron=require('electron');
const child=spawn(electron,[require('node:path').join(__dirname,'runtime-fixture.cjs')],{stdio:'inherit',env:{...process.env,ELECTRON_RUN_AS_NODE:''}});
const timeout=setTimeout(()=>{child.kill();console.error('Runtime test timed out');process.exitCode=1},60000);
child.on('error',e=>{clearTimeout(timeout);console.error(e);process.exitCode=1});
child.on('exit',(code)=>{clearTimeout(timeout);assert.equal(code,0,'Electron runtime test failed')});
