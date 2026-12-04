"""ElevenLabs words -> web/words.json (time-scaled for the sped-up VO, numbers merged for subtitles)."""
import json, sys, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEMPO = 1.05
w = json.load(open(os.path.join(R, 'audio', 'words_raw.json')))['words']
w = [x for x in w if x.get('type', 'word') == 'word']
MERGE = [(['kedua', 'belas.'], 'KE-12.'), (['sembilan', 'belas', 'enam', 'puluh', 'dua.'], '1962.'), (['Enam', 'puluh', 'enam', 'ribu'], '66.000'),
         (['dua-nol.'], '2-0.'), (['sembilan', 'belas', 'tujuh', 'puluh,'], '1970,')]
out, i = [], 0
while i < len(w):
    done = False
    for seq, rep in MERGE:
        if [x['text'] for x in w[i:i + len(seq)]] == seq:
            out.append({'w': rep, 's': round(w[i]['start'] / TEMPO, 3), 'e': round(w[i + len(seq) - 1]['end'] / TEMPO, 3)}); i += len(seq); done = True; break
    if not done:
        out.append({'w': w[i]['text'], 's': round(w[i]['start'] / TEMPO, 3), 'e': round(w[i]['end'] / TEMPO, 3)}); i += 1
json.dump(out, open(os.path.join(R, 'web', 'words.json'), 'w'), ensure_ascii=False, indent=0)
for x in out: print(f"{x['s']:6.2f} {x['e']:6.2f} {x['w']}")
