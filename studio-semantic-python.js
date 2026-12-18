let py;self.onmessage=async e=>{try{const files=e.data.files;if(!Array.isArray(files)||files.length>100||files.reduce((n,f)=>n+f.code.length,0)>1000000)throw Error('Project too large');if(!py){importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js');py=await loadPyodide({indexURL:'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/'})}py.globals.set('_source',JSON.stringify(files));const result=py.runPython(`import ast, symtable, json
def analyze(files):
    out=[]
    for f in files:
        try:
            t=ast.parse(f['code'], filename=f['name'])
            s=symtable.symtable(f['code'],f['name'],'exec')
            imports=[a.name for n in ast.walk(t) if isinstance(n,ast.Import) for a in n.names]
            imports += [('.'*n.level)+(n.module or '') for n in ast.walk(t) if isinstance(n,ast.ImportFrom)]
            out.append(dict(name=f['name'],symbols=[x.get_name() for x in s.get_symbols() if x.is_assigned() or x.is_imported() or x.is_namespace()],imports=imports))
        except (SyntaxError,ValueError) as err:
            out.append(dict(name=f['name'],error=str(err),line=getattr(err,'lineno',1)))
    return out
json.dumps(analyze(json.loads(_source)))
`);postMessage({ok:true,files:JSON.parse(result)})}catch(err){postMessage({ok:false,error:String(err)})}};