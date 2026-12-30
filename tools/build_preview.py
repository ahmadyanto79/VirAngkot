"""Gabungkan www/ menjadi satu berkas HTML (untuk dicoba di browser). python3 build_preview.py <www> <keluar.html>"""
import sys,os,re,base64
w,o=sys.argv[1:3]; R=lambda p:open(os.path.join(w,p),encoding='utf-8').read()
M={'jpg':'image/jpeg','webp':'image/webp','bin':'application/octet-stream','woff':'font/woff'}
D=lambda f:'data:%s;base64,%s'%(M[f.rsplit('.',1)[1]],base64.b64encode(open(os.path.join(w,'data',f),'rb').read()).decode())
h=R('index.html'); css=re.sub(r'url\(data/([^)]+)\)',lambda m:'url(%s)'%D(m[1]),R('style.css'))
h=h.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
h=h.replace('</title>','</title>\n<meta name="claude:search" content="AngkotVir, game 3D narik angkot keliling Jakarta dengan 12 trayek. Pemain menyetir, berhenti di halte, penumpang naik turun dengan animasi, waktu berganti pagi siang sore malam dengan matahari terbenam, bulan dan bintang. Ada polisi tidur, warung, perumahan, papan iklan dan hujan. Mirip bus simulator.">',1)
a='<script>window.ASSETS={'+','.join('"%s":"%s"'%(f,D(f)) for f in sorted(os.listdir(os.path.join(w,'data'))) if not f.endswith('.woff'))+'}</script>'
js=re.findall(r'<script src="([^"]+)"></script>\n?',h)
for i,j in enumerate(js): h=h.replace('<script src="%s"></script>'%j,(a if i==0 else '')+'<script>'+R(j).replace('</script','<\\/script')+'</script>')
open(o,'w',encoding='utf-8').write(h); print(len(h)//1024,'KB')
