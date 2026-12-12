import sys,re
for p in sys.argv[1:]:
    s=open(p).read(); n=0
    for a,b in [("[[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad']]","[[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]"),
                ("[['phone', { width: 390, height: 844 }], ['ipad', { width: 1024, height: 768 }]]","[['phone', { width: 390, height: 844 }], ['ipad', { width: 1024, height: 768 }], ['land', { width: 844, height: 390 }]]")]:
        n+=s.count(a); s=s.replace(a,b)
    open(p,'w').write(s); print(p,n)
