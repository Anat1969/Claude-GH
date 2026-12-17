# Cache front for tts-gemini.py (17.12.2026). Save it as tts.py next to demo.cjs and tts-gemini.py; the cache folder is film/cache next to the video folder.
# Caching front for tts-gemini.py: a line that was already spoken is reused, so a quota error in the middle does not lose the rest.
import hashlib, os, shutil, subprocess, sys, time
voice, out, text = sys.argv[1], sys.argv[2], sys.argv[3]
here = os.path.dirname(os.path.abspath(__file__))
c = os.path.join(here, '..', 'film', 'cache', hashlib.sha1((voice + text).encode()).hexdigest() + '.mp3')
for i in range(int(os.environ.get('TTS_TRIES', '1'))):
    if os.path.exists(c): break
    r = subprocess.run([sys.executable, '-I', os.path.join(here, 'tts-gemini.py'), voice, c + '.tmp.mp3', text], capture_output=True, text=True)
    if r.returncode == 0 and os.path.exists(c + '.tmp.mp3'): os.replace(c + '.tmp.mp3', c); break
    sys.stderr.write((r.stderr or '')[-160:] + '\n'); time.sleep(45)
if not os.path.exists(c): sys.exit('tts: no audio')
shutil.copy(c, out)
