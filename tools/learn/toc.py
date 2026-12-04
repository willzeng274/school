import json,subprocess,sys
CK=open('.data/.learn-cookie').read().strip()
ous={'ECE203':1292266,'ECE207':1295014,'ECE208':1319770,'ECE224':1290797,'ECE252':1294931}
def get(url):
    return subprocess.run(['curl','-sf','-H','Cookie: '+CK,'https://learn.uwaterloo.ca'+url],capture_output=True).stdout
out={}
for c,ou in ous.items():
    j=json.loads(get(f'/d2l/api/le/1.75/{ou}/content/toc'))
    items=[]
    def walk(m,p):
        for x in m.get('Modules',[]): walk(x,p+'/'+x['Title'])
        for t in m.get('Topics',[]): items.append(dict(p=p,t=t['Title'],u=t['Url'],d=t['LastModifiedDate'],ty=t['TypeIdentifier']))
    walk(j,'')
    out[c]=items
json.dump(out,open('.data/learn/toc.json','w'),indent=1)
for c,it in out.items():
    print('##',c,len(it))
    for x in it:
        if x['d']>'2026-10-18' : print(' ',x['d'][:10],x['p'],'|',x['t'],'|',x['u'][-60:])
