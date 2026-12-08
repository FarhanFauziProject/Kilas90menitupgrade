# audio/raw/lNN.mp3 (ElevenLabs eleven_v4 takes, audio/raw.json = who, text, url, word times) -> audio/lNN.mp3 (trimmed, a little faster)
# + audio/takes.json (who, text, url, words [[w, s, e]] in take time, env = 100/s of dB+40 as chars from '0', dur)
import json, os, subprocess
import numpy as np
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(H, 'audio'); SR = 48000
TEMPO = {'uj': 1.10, 'bos': 1.07}
def pcm(fn):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', fn, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
R = json.load(open(os.path.join(A, 'raw.json'))); out = {'_': 'ElevenLabs eleven_v4, flow 2mGUVZ5rZv2L9QD7yVne. Ujang = Gunawan (Bg6KNp66MkNAZdWJECjU), Bos = Agus (hTrWlhYMcFyGnJtLQRmv). One take per line; words = ElevenLabs alignment (tags removed); trimmed + atempo by tools/takes.py.'}
for k, (who, txt, url, words) in R.items():
    raw = os.path.join(A, 'raw', k + '.mp3'); a = pcm(raw); hop = SR // 100
    db = np.array([20 * np.log10(np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2) + 1e-12)) for i in range(len(a) // hop)])
    on = np.where(db > db.max() - 32)[0]; t0 = max(0, on[0] / 100 - 0.04); t1 = min(len(a) / SR, on[-1] / 100 + 0.12)
    tp = TEMPO[who]; fn = os.path.join(A, k + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'atrim={t0:.3f}:{t1:.3f},asetpts=PTS-STARTPTS,atempo={tp},afade=t=in:d=0.01', '-ar', '44100', '-b:a', '160k', fn], check=True)
    b = pcm(fn); n = len(b) // hop
    env = ''.join(chr(48 + int(max(0, min(60, 20 * np.log10(np.sqrt(np.mean(b[i * hop:(i + 1) * hop] ** 2) + 1e-12)) + 40)))) for i in range(n))
    ws = [[w, round(max(0, (s - t0) / tp), 3), round(max(0, (e - t0) / tp), 3)] for w, s, e in words]
    out[k] = {'who': who, 'text': txt, 'url': url, 'words': ws, 'env': env, 'dur': round(len(b) / SR, 2)}
    print(k, who, out[k]['dur'])
json.dump(out, open(os.path.join(A, 'takes.json'), 'w'), ensure_ascii=False, indent=1)
