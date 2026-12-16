"""단어, 예문, 한 글자 소리를 VOICEVOX Nemo로 읽어 audio/*.mp3 를 만든다.
읽기가 js/words.js 의 후리가나와 다르면 report.txt 에 적고, 그 파일은 만들지 않는다.
환경 변수 ONLY 에 첫 글자를 적으면 그것만 만든다 (w 단어, e 예문, k 글자)."""
import json, os, re, subprocess, sys, urllib.parse, urllib.request

URL = "http://127.0.0.1:50121"
VOICE = os.environ.get("VOICE", "")
O, E = "おこそとのほもよろごぞどぼぽょ", "えけせてねへめれげぜでべぺ"
ROWS = {"あ": "あかさたなはまやらわがざだばぱゃ", "い": "いきしちにひみりぎじびぴ", "う": "うくすつぬふむゆるぐずぶぷゅ", "え": E, "お": O}


def post(path, body=b""):
    req = urllib.request.Request(URL + path, data=body, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def norm(s):
    s = "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ン" else c for c in s)
    s = re.sub(r"[^ぁ-んー]", "", s)
    out = ""
    for c in s:
        prev = out[-1:]
        if c == "ー":
            c = next((v for v, row in ROWS.items() if prev and prev in row), "")
        elif c == "う" and prev and prev in O:
            c = "お"
        elif c == "い" and prev and prev in E:
            c = "え"
        out += c
    return out.translate(str.maketrans("はへをづぢ", "わえおずじ"))


words = json.load(open("words.json", encoding="utf-8"))
speakers = json.loads(urllib.request.urlopen(URL + "/speakers", timeout=30).read())
styles = [(s["name"], t["name"], t["id"]) for s in speakers for t in s["styles"]]
lines = ["voices: " + ", ".join(f"{a}/{b}={i}" for a, b, i in styles)]
sid = int(VOICE) if VOICE else styles[0][2]
lines.append(f"used: {sid}")
os.makedirs("audio", exist_ok=True)
bad = 0
for w in words:
    if not w["file"].startswith(tuple(os.environ.get("ONLY") or "wek")):
        continue
    q = json.loads(post(f"/audio_query?speaker={sid}&text={urllib.parse.quote(w['text'])}"))
    got = "".join(m["text"] for p in q["accent_phrases"] for m in p["moras"])
    same = got == w["want"] if w.get("exact") else norm(got) == norm(w["want"])
    lines.append(f"{'ok ' if same else 'BAD'} {w['file']} {w['text']} | {got} | {w['want']}")
    if not same:
        bad += 1
        continue
    q["speedScale"] = 0.75 if w.get("exact") else 0.88
    q["prePhonemeLength"], q["postPhonemeLength"] = 0.1, 0.2
    wav = post(f"/synthesis?speaker={sid}", json.dumps(q).encode())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "-", "-ac", "1", "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "24000", "-b:a", "56k", f"audio/{w['file']}.mp3"], input=wav, check=True)
lines.append(f"mismatch: {bad}")
open("report.txt", "w", encoding="utf-8").write("\n".join(lines))
print("\n".join(lines))
