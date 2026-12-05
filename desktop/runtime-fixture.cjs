const {app,BrowserWindow,dialog}=require('electron');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{let root;try{
root=await fs.mkdtemp(path.join(os.tmpdir(),'tichor-test-'));
await fs.writeFile(path.join(root,'sample.py'),'raise RuntimeError("must not execute")\n');
dialog.showOpenDialog=async()=>({canceled:false,filePaths:[root]});
dialog.showMessageBox=async()=>({response:1});
require('./main.cjs');
await app.whenReady();
let win;for(let i=0;i<100&&!win;i++){win=BrowserWindow.getAllWindows()[0];if(!win)await new Promise(r=>setTimeout(r,100))}
assert.ok(win);
if(win.webContents.isLoading())await new Promise(r=>win.webContents.once('did-finish-load',r));
const run=code=>win.webContents.executeJavaScript(code);
for(let i=0;i<100;i++){if(await run('!!document.querySelector(".monaco-editor")'))break;await new Promise(r=>setTimeout(r,100))}
assert.ok(await run('!!document.querySelector(".monaco-editor")'));
assert.equal(await run('typeof process'),'undefined');
await run('studio.folder()');
assert.ok((await run('studio.list("")')).some(x=>x.name==='sample.py'));
await run('studio.newFile("new.py")');
await run('studio.save("new.py","print(42)")');
assert.equal(await run('studio.read("new.py")'),'print(42)');
assert.equal(await fs.readFile(path.join(root,'new.py'),'utf8'),'print(42)');
assert.equal(await run('studio.read("../outside").then(()=>false,()=>true)'),true);
assert.equal(await run('studio.newFile("new.py").then(()=>false,()=>true)'),true);
await run('window.testOutput="";studio.output(t=>window.testOutput+=t);studio.run("check","sample.py",[])');
for(let i=0;i<100;i++){if((await run('window.testOutput')).includes('Process exited:'))break;await new Promise(r=>setTimeout(r,100))}
assert.match(await run('window.testOutput'),/Syntax OK[\s\S]*Process exited: 0/);
await run('window.testOutput="";studio.run("run","new.py",[])');
for(let i=0;i<100;i++){if((await run('window.testOutput')).includes('Process exited:'))break;await new Promise(r=>setTimeout(r,100))}
assert.match(await run('window.testOutput'),/42[\s\S]*Process exited: 0/);
await run('studio.save("new.py","print(input())")');
await run('window.testOutput="";studio.run("run","new.py",[])');
await run('studio.stdin("Tichor interactive input")');
for(let i=0;i<100;i++){if((await run('window.testOutput')).includes('Process exited:'))break;await new Promise(r=>setTimeout(r,100))}
assert.match(await run('window.testOutput'),/Tichor interactive input[\s\S]*Process exited: 0/);
await run('window.testOutput="";studio.run("debug","new.py",[])');
await run('studio.stdin("quit")');
for(let i=0;i<100;i++){if((await run('window.testOutput')).includes('Process exited:'))break;await new Promise(r=>setTimeout(r,100))}
assert.match(await run('window.testOutput'),/\(Pdb\)[\s\S]*Process exited:/);
await run('window.testOutput="";studio.run("venv","",[])');
for(let i=0;i<200;i++){if((await run('window.testOutput')).includes('Process exited:'))break;await new Promise(r=>setTimeout(r,100))}
assert.match(await run('window.testOutput'),/Process exited: 0/);
assert.ok(await fs.stat(path.join(root,'.venv','pyvenv.cfg')));
console.log('Electron runtime smoke checks passed');await fs.rm(root,{recursive:true,force:true});app.exit(0);
}catch(e){console.error(e);if(root)await fs.rm(root,{recursive:true,force:true}).catch(()=>{});app.exit(1)}})();
