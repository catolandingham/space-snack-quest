# Builds searchlight.html from src/ and the shared ship-trip blocks (yellow band, ship UI, approved art). Run: python3 build.py
import re
R='/workspace/ship-trip/game10-reversi/reversi.html'
rv=open(R).read().split('\n')
yellow='\n'.join(rv[14:139])            # APPROVED YELLOW START..END
art='\n'.join(rv[396:679])              # APPROVED ART START..END
ui=open('/workspace/ship-trip/shipui/ship-ui.js').read()
head='''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Searchlight Sneak - Space Snack Quest</title>
<style>
  html,body{margin:0;height:100%;background:#151a2c;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
  #game{display:block;width:100vw;height:100vh;height:100dvh;touch-action:none}
</style>
</head>
<body>
<canvas id="game"></canvas>
<script>
'''
out=head+open('src/tuning.js').read()+'\n'+yellow+'\n'+ui+'\n'+art+'\n'+open('/workspace/chapter-pieces/shared/piece-common.js').read()+'\n'+open('src/scenery.js').read()+'\n'+open('src/main.js').read()+'\n</script>\n</body>\n</html>\n'
open('searchlight.html','w').write(out)
print('ok', len(out))
