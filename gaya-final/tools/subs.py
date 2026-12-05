"""Subtitle chunks for gaya-final from audio/words.json (edited VO timeline): spelled-out numbers become numerals, max 2 tokens
per chunk, a chunk never spans a sentence end. Writes web/gf/subs.json = [[[TEXT, t0, t1], ...], ...] (subtitleK format, capitals)."""
import json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
W = json.load(open(os.path.join(ROOT, 'audio', 'words.json')))
NUM = [   # spoken words (lower, no punctuation) -> one token on screen
    ('dua ratus delapan juta euro', '€208 JUTA'), ('empat koma dua triliun rupiah', 'Rp 4,2 T'), ('tiga puluh koma tujuh juta', 'Rp 30,7 JT'),
    ('tiga menit lima puluh dua detik', '3 MNT 52 DTK'), ('tiga ratus tujuh puluh dua', '372'), ('seratus tiga puluh lima ribu', '135 RIBU'),
    ('dua puluh delapan', '28'), ('dua ratus enam puluh sembilan kilometer', '269 KM'), ('lima belas', '15'), ('empat menit', '4 MENIT'),
    ('dua kali', '2 KALI'), ('satu', '1'), ('al nassr', 'AL NASSR'), ('tol cipali', 'TOL CIPALI')]
clean = lambda s: re.sub(r'[^\wà-ÿ]', '', s.lower())
toks, i = [], 0
while i < len(W):
    hit = None
    for spoken, shown in NUM:
        n = len(spoken.split())
        if [clean(w[0]) for w in W[i:i + n]] == spoken.split(): hit = (shown, n); break
    if hit:
        shown, n = hit; end = W[i + n - 1][0]; toks.append([shown + (end[-1] if end[-1] in '.,!?:' else ''), W[i][1], W[i + n - 1][2]]); i += n
    else: toks.append(list(W[i])); i += 1
BREAK_BEFORE = {'28'}
chunks, cur = [], []
for t in toks:
    txt = t[0]; stop = txt[-1] in '.!?:,' or txt.endswith('...')
    word = re.sub(r'(\.\.\.|[.,!?:])$', '', txt).upper().replace('SIUUUU', 'SIUUU!').replace('RP ', 'Rp ')
    if word in BREAK_BEFORE and cur: chunks.append(cur); cur = []   # the number appears only when it is spoken (visuals reach it first)
    cur.append([word, t[1], t[2]])
    if stop or len(cur) == 2: chunks.append(cur); cur = []
if cur: chunks.append(cur)
json.dump(chunks, open(os.path.join(ROOT, 'web', 'gf', 'subs.json'), 'w'), ensure_ascii=False)
print(len(chunks), 'chunks'); print(' | '.join(' '.join(w[0] for w in c) for c in chunks))
