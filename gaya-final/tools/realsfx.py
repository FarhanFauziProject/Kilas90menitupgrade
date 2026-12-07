"""Real recorded SFX from BigSoundBank (CC0 1.0, Joseph Sardin) into gaya-final/audio/sfx/.
   python tools/realsfx.py cari <english word>          -> id, duration-free title list
   python tools/realsfx.py ambil <id> <nama> [maxdtk]   -> audio/sfx/<nama>.mp3 (silence trimmed, faded) + INDEX.json"""
import json, os, re, subprocess, sys, urllib.request
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio', 'sfx')
get = lambda u: subprocess.run(['curl', '-sfL', '--max-time', '60', u], capture_output=True, check=True).stdout
if sys.argv[1] == 'cari':
    s = get('https://bigsoundbank.com/search?q=' + sys.argv[2]).decode('utf8', 'ignore')
    for m in re.finditer(r"<h2[^>]*><a href='/[^']*-s(\d{4})\.html'>([^<]+)</a>", s): print(m.group(1), m.group(2))
elif sys.argv[1] == 'ambil':
    i, nm = sys.argv[2], sys.argv[3]; mx = float(sys.argv[4]) if len(sys.argv) > 4 else 12
    raw = os.path.join('/tmp', i + '.mp3'); open(raw, 'wb').write(get(f'https://bigsoundbank.com/UPLOAD/mp3/{i}.mp3'))
    out = os.path.join(A, nm + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'silenceremove=start_periods=1:start_threshold=-45dB,atrim=0:{mx},afade=t=out:st={max(0, mx - 0.4)}:d=0.4', '-ar', '48000', '-b:a', '160k', out], check=True)
    ix = os.path.join(A, 'INDEX.json'); d = json.load(open(ix)); d[nm] = {'bigsoundbank_id': i, 'url': f'https://bigsoundbank.com/UPLOAD/mp3/{i}.mp3', 'license': 'CC0 1.0 (BigSoundBank, Joseph Sardin)'}
    json.dump(d, open(ix, 'w'), indent=1); print('ok', out)
