"""
Generuje szczegóły haseł do stron słów: wymowę (IPA, amerykańska) i przykładowe zdania EN–PL.
Wynik: fliq.client/src/data/details/NN.tsv — po 250 pozycji listy częstości w pliku (01 = miejsca 1–250 itd.),
wczytywane w aplikacji dopiero na stronie słowa (src/data/wordDetails.ts).

Źródła (pobierz do jednego katalogu, np. %TEMP%/fliq-data):
  https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences.tsv.bz2
  https://downloads.tatoeba.org/exports/per_language/pol/pol_sentences.tsv.bz2
  https://downloads.tatoeba.org/exports/links.tar.bz2
  https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict
Tatoeba: CC BY 2.0 FR (podajemy źródło przy przykładach i na stronie „O Fliq”), CMUdict: licencja BSD.

Uruchomienie (z katalogu repozytorium):  python -I -X utf8 tools/word_details.py <katalog ze źródłami>

Przykład trafia do słowa tylko wtedy, gdy polskie zdanie zawiera któreś z naszych tłumaczeń (porównanie po początku
wyrazu, bo polski się odmienia) — to odsiewa zdania z innym znaczeniem słowa (dressing: sos, a nie „ubiera się”).
"""

import bz2
import collections
import csv
import pathlib
import re
import sys
import tarfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORDS_CSV = ROOT / 'fliq.client' / 'src' / 'data' / 'words.csv'
OUT_DIR = ROOT / 'fliq.client' / 'src' / 'data' / 'details'
MAX_EXAMPLES = 3
# Nasze przykłady dla słów, których Tatoeba nie ma (źródło, edytowalne): linia „id, zdanie EN, zdanie PL”, pliki
# po 250 miejsc listy częstości jak details/. Trafiają do słowa po zdaniach z Tatoeby, do MAX_EXAMPLES. Czwarta kolumna
# „ok” — tłumaczenie w zdaniu PL sprawdzone ręcznie (forma, której kontrola nie rozpozna: kupiec → kupcy, oś → osi).
FLIQ_DIR = ROOT / 'tools' / 'examples'
# Tyle miejsc listy częstości w jednym pliku — tak samo w fliq.client/src/data/wordDetails.ts (detailsFile)
FILE_SIZE = 250

# Zdania z tymi słowami pomijamy, chyba że to właśnie hasło (np. przykład do „murder”)
AVOID = set('''sex sexy sexual naked nude rape raped rapist suicide porn fuck fucking fucked shit bitch whore nazi nazis
hitler murder murdered murderer kill killed killing kills cocaine heroin drunk penis vagina breasts'''.split())

VOWELS = {
    'AA': 'ɑː', 'AE': 'æ', 'AH': 'ʌ', 'AO': 'ɔː', 'AW': 'aʊ', 'AY': 'aɪ', 'EH': 'e', 'ER': 'ɝː', 'EY': 'eɪ',
    'IH': 'ɪ', 'IY': 'iː', 'OW': 'oʊ', 'OY': 'ɔɪ', 'UH': 'ʊ', 'UW': 'uː',
}
CONSONANTS = {
    'B': 'b', 'CH': 'tʃ', 'D': 'd', 'DH': 'ð', 'F': 'f', 'G': 'ɡ', 'HH': 'h', 'JH': 'dʒ', 'K': 'k', 'L': 'l', 'M': 'm',
    'N': 'n', 'NG': 'ŋ', 'P': 'p', 'R': 'r', 'S': 's', 'SH': 'ʃ', 'T': 't', 'TH': 'θ', 'V': 'v', 'W': 'w', 'Y': 'j',
    'Z': 'z', 'ZH': 'ʒ',
}
# Zbitki spółgłosek, od których może się zaczynać sylaba angielska (do podziału na sylaby i miejsca akcentu)
ONSETS = {tuple(cluster.split('_')) for cluster in (
    'P_R T_R K_R B_R D_R G_R F_R TH_R SH_R P_L K_L B_L G_L F_L S_L S_P S_T S_K S_M S_N S_W S_F T_W D_W K_W G_W TH_W '
    'S_P_R S_T_R S_K_R S_P_L S_K_W P_Y B_Y K_Y F_Y V_Y M_Y HH_Y').split()}
ONSETS |= {(c,) for c in CONSONANTS if c != 'NG'}


def to_ipa(phones: list[str]) -> str:
    """ARPAbet z CMUdict → IPA; akcent (ˈ, ˌ) przed sylabą, podział na sylaby z jak najdłuższym nagłosem."""
    # Nieakcentowane ER przed samogłoską to ə + r, a r zaczyna następną sylabę (submarine: /ˈsʌbməˌriːn/)
    split_er = []
    for i, p in enumerate(phones):
        if p == 'ER0' and i + 1 < len(phones) and phones[i + 1][-1].isdigit():
            split_er += ['AH0', 'R']
        else:
            split_er.append(p)
    phones = split_er
    vowels = [i for i, p in enumerate(phones) if p[-1].isdigit()]
    starts = {}
    for a, b in zip(vowels, vowels[1:]):
        cluster = [p for p in phones[a + 1:b]]
        split = len(cluster)
        for k in range(len(cluster) + 1):
            if k == len(cluster) or tuple(cluster[k:]) in ONSETS:
                split = k
                break
        starts[b] = a + 1 + split
    starts[vowels[0]] = 0
    marks = {}
    if len(vowels) > 1:
        for v in vowels:
            stress = phones[v][-1]
            if stress in '12':
                marks[starts[v]] = 'ˈ' if stress == '1' else 'ˌ'
    out = []
    for i, p in enumerate(phones):
        out.append(marks.get(i, ''))
        if p[-1].isdigit():
            base, stress = p[:-1], p[-1]
            if base == 'AH' and stress == '0':
                out.append('ə')
            elif base == 'ER' and stress == '0':
                out.append('ɚ')
            elif base == 'IY' and stress == '0':
                out.append('i')
            else:
                out.append(VOWELS[base])
        else:
            out.append(CONSONANTS[p])
    return '/' + ''.join(out) + '/'


def pronunciation(variants: list[list[str]], pos: str) -> list[str]:
    """Z kilku wymów: rzeczownik i przymiotnik z akcentem jak najwcześniej (a record), czasownik — jak najpóźniej
    (to record). Inne części mowy: pierwsza z CMUdict. Formy bez akcentu (good: G IH0 D — zredukowana w szybkiej
    mowie) odpadają, gdy jest wariant z akcentem głównym."""
    stressed = [v for v in variants if any(p.endswith('1') for p in v)] or variants
    def stress_at(phones):
        return next((i for i, p in enumerate(phones) if p.endswith('1')), 0)
    if pos in ('noun', 'adj'):
        return min(stressed, key=stress_at)
    if pos == 'verb':
        return max(stressed, key=stress_at)
    return stressed[0]


def load_sentences(path: pathlib.Path) -> dict[int, str]:
    sentences = {}
    with bz2.open(path, 'rt', encoding='utf-8') as f:
        for line in f:
            parts = line.rstrip('\n').split('\t')
            if len(parts) >= 3:
                sentences[int(parts[0])] = parts[2].replace('\t', ' ').strip()
    return sentences


def tokens(text: str) -> list[str]:
    return re.findall(r"[a-z]+(?:'[a-z]+)?", text.lower())


def forms(word: str, pos: str) -> set[str]:
    """Hasło i regularne odmiany (runs, walked, studying…) — nieregularnych nie zgadujemy."""
    f = {word}
    if pos in ('verb', 'noun'):
        f |= {word + 's', word + 'es'}
        if word.endswith('y'):
            f.add(word[:-1] + 'ies')
    if pos == 'verb':
        f |= {word + 'ed', word + 'd', word + 'ing'}
        if word.endswith('e'):
            f.add(word[:-1] + 'ing')
        if word.endswith('y'):
            f.add(word[:-1] + 'ied')
        if len(word) >= 3 and word[-1] not in 'aeiouwxy' and word[-2] in 'aeiou' and word[-3] not in 'aeiou':
            f |= {word + word[-1] + 'ed', word + word[-1] + 'ing'}
    return f


def stems(translations: list[str]) -> list[str]:
    """Początki polskich tłumaczeń — „kuchnia” → „kuchn”, żeby pasowało też „kuchni”, „kuchnię”."""
    out = []
    for t in re.findall(r'\w+', ' '.join(translations).lower()):
        if len(t) >= 3:
            out.append(t[:max(3, len(t) - 2 if len(t) > 5 else len(t) - 1)])
        # Czasownik niedokonany → dokonany: otrzymywać → otrzymał, opisywać → opisała, dostawać → dostał
        aspect = re.match(r'(\w{3,}?)(?:ywa|iwa|wa)ć$', t)
        if aspect and len(aspect.group(1)) >= 4:
            out.append(aspect.group(1))
    return out


def load_fliq_examples() -> dict[str, list[tuple[str, str, bool]]]:
    examples = collections.defaultdict(list)
    for path in sorted(FLIQ_DIR.glob('*.tsv')):
        for n, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
            if not line.strip():
                continue
            parts = line.split('\t')
            if len(parts) not in (3, 4) or not all(parts) or parts[3:] not in ([], ['ok']):
                sys.exit(f'{path.name}:{n}: oczekuję „id, zdanie EN, zdanie PL[, ok]”, a jest: {line!r}')
            examples[parts[0]].append((parts[1].strip(), parts[2].strip(), parts[3:] == ['ok']))
    return examples


def fliq_problem(word: dict, s_en: str, s_pl: str, checked: bool = False) -> str | None:
    """Ta sama kontrola co zdań z Tatoeby: hasło w zdaniu EN, nasze tłumaczenie w zdaniu PL, długość i interpunkcja."""
    en = word['en'].lower()
    toks = tokens(s_en)
    if not forms(en, word['pos']) & set(toks):
        return 'brak hasła (albo jego regularnej odmiany) w zdaniu EN'
    # Luźniej niż przy Tatoebie (te zdania piszemy w znaczeniu ze słownika, kontrola łapie tylko pomyłki): rdzeń
    # w dowolnym miejscu wyrazu i krótszy — przechodzą przedrostki i oboczności (reagować → zareagowała, czuły → czule)
    words_pl = [t for t in re.findall(r'\w+', word['pl_all'].lower()) if len(t) >= 2]
    roots = [t[:max(3, len(t) - (4 if len(t) >= 7 else 2))] for t in words_pl] + stems(words_pl)
    # Oboczności: zastępować → zastąpić, dąb → dębu, wóz → wozu
    fold = str.maketrans('ąęó', 'eeo')
    if not checked and not any(r.translate(fold) in s_pl.lower().translate(fold) for r in roots):
        return 'brak tłumaczenia ze słownika w zdaniu PL'
    if not 3 <= len(toks) <= 16 or len(s_en) > 100 or len(s_pl) > 110:
        return 'za długie albo za krótkie'
    if not (s_en[:1].isupper() and s_pl[:1].isupper() and s_en[-1] in '.!?' and s_pl[-1] in '.!?'):
        return 'zdanie bez wielkiej litery albo kropki'
    return None


def main(data: pathlib.Path) -> None:
    eng = load_sentences(data / 'eng_sentences.tsv.bz2')
    pol = load_sentences(data / 'pol_sentences.tsv.bz2')
    pairs = []
    with tarfile.open(data / 'links.tar.bz2', 'r:bz2') as archive:
        member = next(m for m in archive.getmembers() if m.name.endswith('.csv'))
        for line in archive.extractfile(member):
            a, b = (int(x) for x in line.split(b'\t'))
            if a in eng and b in pol:
                pairs.append((a, eng[a], b, pol[b]))

    index = collections.defaultdict(list)
    for i, (_, en, _, _) in enumerate(pairs):
        for t in set(tokens(en)):
            index[t].append(i)

    cmu = collections.defaultdict(list)
    for line in open(data / 'cmudict.dict', encoding='utf-8'):
        parts = line.split('#')[0].split()
        if parts:
            cmu[parts[0].split('(')[0]].append(parts[1:])

    words = list(csv.DictReader(open(WORDS_CSV, encoding='utf-8')))
    fliq = load_fliq_examples()
    unknown = set(fliq) - {w['id'] for w in words}
    if unknown:
        sys.exit(f'tools/examples: nieznane id słów: {", ".join(sorted(unknown))}')
    problems = []
    used = collections.Counter()
    rows = collections.defaultdict(list)
    stats = collections.Counter()
    for word in sorted(words, key=lambda w: int(w['rank'])):
        en = word['en'].lower()
        ipa = to_ipa(pronunciation(cmu[en], word['pos'])) if en in cmu else ''
        examples = []
        if ' ' not in en:
            word_stems = stems(word['pl_all'].split('|'))
            scored = []
            for i in {i for f in forms(en, word['pos']) for i in index.get(f, [])}:
                en_id, s_en, pl_id, s_pl = pairs[i]
                toks = tokens(s_en)
                if not 3 <= len(toks) <= 14 or len(s_en) > 90 or len(s_pl) > 100:
                    continue
                if any(t in AVOID for t in toks) and en not in AVOID:
                    continue
                if not s_pl[:1].isupper() or s_pl[-1] not in '.!?…"”':
                    continue
                if not any(re.search(r'\b' + re.escape(s), s_pl.lower()) for s in word_stems):
                    continue
                score = -abs(len(toks) - 7) * 0.4 - (1.5 if re.search(r"\b(Tom|Mary)\b", s_en) else 0)
                scored.append((score, en_id, s_en, pl_id, s_pl))
            chosen: list[set[str]] = []
            for score, en_id, s_en, pl_id, s_pl in sorted(scored, key=lambda s: (-(s[0] - used[s[1]] * 3), s[1])):
                # Bez prawie takich samych zdań (Tatoeba ma wiele wariantów: „was a singer” / „is a singer”)
                toks = set(tokens(s_en))
                if any(len(toks & other) / len(toks | other) >= 0.5 for other in chosen):
                    continue
                chosen.append(toks)
                examples.append((s_en, s_pl, f'{en_id}:{pl_id}'))
                used[en_id] += 1
                if len(examples) == MAX_EXAMPLES:
                    break
        for s_en, s_pl, checked in fliq.get(word['id'], []):
            problem = fliq_problem(word, s_en, s_pl, checked)
            if problem:
                problems.append(f'{word["id"]} {word["en"]}: {problem} — {s_en} | {s_pl}')
            elif len(examples) < MAX_EXAMPLES and s_en not in {e[0] for e in examples}:
                examples.append((s_en, s_pl, 'fliq'))
                stats['przykładów Fliq'] += 1
        stats['słów'] += 1
        stats['z wymową'] += bool(ipa)
        stats['z przykładem'] += bool(examples)
        if ipa or examples:
            fields = [word['id'], ipa] + [x for example in examples for x in example]
            rows[(int(word['rank']) - 1) // FILE_SIZE + 1].append('\t'.join(fields))

    OUT_DIR.mkdir(exist_ok=True)
    for old in OUT_DIR.glob('*.tsv'):
        old.unlink()
    for bucket, lines in sorted(rows.items()):
        (OUT_DIR / f'{bucket:02}.tsv').write_text('\n'.join(lines) + '\n', encoding='utf-8', newline='\n')
    print(dict(stats))
    if problems:
        print(f'Pominięte przykłady Fliq ({len(problems)}):', *problems, sep='\n  ')


if __name__ == '__main__':
    main(pathlib.Path(sys.argv[1]))
