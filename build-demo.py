import base64,re,os
R=os.path.dirname(os.path.abspath(__file__))+'/';W=R+'web/';rd=lambda f:open(f).read()
c=re.sub(r'url\((\S+?\.woff2)\)',lambda m:'url(data:font/woff2;base64,'+base64.b64encode(open(W+m[1],'rb').read()).decode()+')',rd(W+'style.css'))
h=re.sub(r'<link rel="(?:icon|apple-touch-icon)".*?>\n','',rd(W+'index.html')).replace('<link rel="stylesheet" href="style.css">','<style>'+c+'</style>')
h=re.sub(r'<script src="firebase.js"></script>\n<script src="trophies.js"></script>\n<script src="app.js"></script>',lambda m:'<script>'+rd(R+'demo-seed.js')+'</script><script>'+rd(W+'trophies.js')+'</script><script>'+rd(W+'app.js')+'</script>',h)
open(R+'../trofeus-demo.html','w').write(h)
