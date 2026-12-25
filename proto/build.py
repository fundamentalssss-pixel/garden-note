# Makes the try-out page from the live app: python3 proto/build.py OUTDIR  (the app's own index.html is not changed)
import re,os,shutil,sys,glob
P=os.path.dirname(os.path.abspath(__file__));A=os.path.dirname(P);O=sys.argv[1];os.makedirs(O+'/plants',exist_ok=True)
s=open(A+'/index.html',encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]);s=s.replace(a,b)
i=s.index('<title>');j=s.index('</title>');s=s[:i]+'<title>立体の菜園（試作）'+s[j:]
i=s.index('<meta name="claude:search"');j=s.index('>',i);s=s[:i]+'<meta name="claude:search" content="家庭菜園アプリの試作版。畑を斜め上から見た立体の図で、野菜が日数に応じて6段階で育ち、トンネル・支柱・ネットの設置を記録でき、天気と四季で景色が変わる。日にちを動かすつまみと早送り、野菜53種類の生長図鑑つき。サンプルの畑が入っている。3Dガーデン、箱庭。">'+s[j+1:]
pl=sorted(os.path.basename(f) for f in glob.glob(P+'/plants/*.js') if not f.endswith('kit.js'))
js=['three.min.js','plants/kit.js']+['plants/'+f for f in pl]+['garden3d.js']
r('</head>','<link rel="stylesheet" href="app3d.css">\n</head>') if s.count('</head>')==1 else None
k=s.index('<script>\n',s.index('id="cam-f"'));s=s[:k]+''.join(f'<script src="{f}"></script>\n' for f in js)+s[k:]
if 'app3d.css' not in s:s=s.replace('</style>','</style>\n<link rel="stylesheet" href="app3d.css">',1)
k='if(!S||!S.beds)S=sample();';r(k,open(P+'/sample3d.js',encoding='utf8').read()+k+'\n'+open(P+'/app3d.js',encoding='utf8').read()+'\nsetTimeout(()=>{g3Track();g3Sample();render()});\n'+("window.__T={shapes:g3Shapes,plan:g3Plan,beds:g3Beds,changes:g3Changes,get S(){return S},render,mutate,gearForm,zooForm,data:g3Data,day(d,w){g3Day=d;g3Wx=w;render()}};\n" if 'test' in sys.argv else ''))
r("""<div class="map${mode&&mode!=='rot'?' editing':''}">""","""${g3Use()?g3Html():`<div class="map${mode&&mode!=='rot'?' editing':''}">${isNow&&!mode?g3Top():''}""")
r("""${mode?'':snapDots(G,ys,isNow)}</svg></div>""","""${mode||isNow?'':snapDots(G,ys,isNow)}</svg></div>`}""")
r(" const svg=view.querySelector('#map');if(!svg)return;"," g3Bind();const svg=view.querySelector('#map');if(!svg)return;")
r("return `${S.sample?`<p class=\"sample\">","return `<p class=\"protobar\">試作品です。ここでの記録は、いつものアプリには入りません。</p>${S.sample?`<p class=\"sample\">")
r('if(used.has(k)||!loadedOK)','if(1)')
r(' ${tools}\n'," ${tools}${mode==='beds'?g3BedTools():''}\n")
r("${isNow?todayPart():''}","${isNow?g3Ready()+todayPart():''}")
r("mode==='beds'&&(S.snaps||[]).some(x=>x.g===S.gid)?","0?")
r("mode==='beds'&&GB.length?'<div class","mode==='beds'?g3GearList():0?'<div class")
r('=()=>{upd();mup()};upd();mup();','=()=>{upd();mup()};upd();mup();g3BedForm(isNew?null:b);')
r("textContent='撤去する';\n}\n// 名前を入れずに","textContent='撤去する';g3CutForm(b);\n}\n// 名前を入れずに")
r(" if(o.mode==='no')s+=noSvg(G,{edit"," s+=g3Flat(G,beds,o,fs,sw);if(o.mode==='no')s+=noSvg(G,{edit")
r('#bedclear,#snaprest,','#bedclear,#snaprest,.g3rb,.g3wt,.g3g,')
r("k=S.tasks.find(x=>x.id===el.dataset.task),c=cq(k.ref);","k=S.tasks.find(x=>x.id===el.dataset.task),c=cq(k.ref);g3Done(k);")
r("function taskForm(k,o={}){","function taskForm(k,o={}){if(k?.gear)return g3OpenTask(k);")
r('<button class="ghost" data-deltask="${k.id}" aria-label="削除">削除</button>','${k.gear?`<button class="ghost" data-etask="${k.id}">直す</button>`:`<button class="ghost" data-deltask="${k.id}" aria-label="削除">削除</button>`}')
r('const save=()=>{try{','const save=()=>{g3Track();try{')
r('いつものアプリには入りません。</p>','いつものアプリには入りません。${g3Other()}</p>')
s=re.sub(r'<link[^>]*rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?','',s)
open(O+'/index.html','w',encoding='utf8').write(s)
for f in js+['app3d.css']:shutil.copy(P+'/'+f,O+'/'+f)
shutil.copy(A+'/nouyaku.json',O)
print(len(js),'files')
