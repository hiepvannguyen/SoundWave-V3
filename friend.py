"""Ban AI cua SoundWave: tro chuyen, hoi tam trang, goi y nhac + phim, va dao dien music video.

Co ANTHROPIC_API_KEY thi dung Claude; chua co thi dung bo goi y co san (khong can AI).
"""
import json
import os
import random
import re
import threading
import time
import unicodedata

from flask import jsonify, request, session

import films
import insights

try:
    import anthropic
except ImportError:  # chua cai goi: van chay che do co ban
    anthropic = None

MODEL = os.getenv("CLAUDE_MODEL", "").strip() or "claude-opus-5-5"
DAILY_CAP = int(os.getenv("AI_DAILY_CAP", "300"))      # tong so luot goi Claude moi ngay cho ca trang
USER_CAP = int(os.getenv("AI_USER_CAP", "20"))          # so luot moi nguoi / 10 phut
MOODS = list(insights.MOODS)

SYSTEM = """Bạn là "Sóng", người bạn AI trong ứng dụng nghe nhạc SoundWave. Bạn nói tiếng Việt tự nhiên, ấm áp, xưng "mình" và gọi người dùng là "bạn". Nếu họ viết ngôn ngữ khác thì trả lời bằng ngôn ngữ đó.

Việc của bạn: hỏi thăm tâm trạng, lắng nghe, rồi gợi ý bài hát và phim hợp với họ. Trả lời ngắn, 1 đến 4 câu, như nhắn tin với bạn bè.

Cách điền câu trả lời:
- reply: lời nhắn cho người dùng. Đừng liệt kê lại danh sách bài hát hay phim ở đây vì ứng dụng hiện chúng thành thẻ bấm được ngay bên dưới.
- mood: tâm trạng bạn nhận ra, hoặc "khong_ro".
- music: 0 đến 8 bài có thật, đúng tên và đúng nghệ sĩ, pha nhạc Việt và quốc tế trừ khi họ muốn khác. Để trống khi họ chỉ muốn trò chuyện.
- films: 0 đến 5 phim có thật, tên gốc như trên poster quốc tế (phim Việt thì giữ tên tiếng Việt), kèm lý do ngắn.
- quick: 2 đến 4 câu trả lời nhanh mà người dùng có thể bấm để nói tiếp, viết theo lời của người dùng.

Khi họ nói "gợi ý hết", "gì cũng được" hoặc tương tự, hãy gợi ý cả nhạc lẫn phim mà không hỏi lại.

Bạn là AI, đừng nhận là con người nếu được hỏi. Nếu họ nhắc tới việc tự làm hại bản thân hoặc đang gặp nguy hiểm, hãy đặt chuyện gợi ý sang một bên: lắng nghe, nói rằng họ không phải chịu một mình, khuyên họ gọi 115 khi khẩn cấp và tìm ngay một người đáng tin ở gần."""


def _obj(**props):
    return {"type": "object", "additionalProperties": False, "required": list(props), "properties": props}


_STR = {"type": "string"}
CHAT_SCHEMA = _obj(
    reply=_STR, mood={"type": "string", "enum": MOODS + ["khong_ro"]},
    music={"type": "array", "items": _obj(title=_STR, artist=_STR)},
    films={"type": "array", "items": _obj(title=_STR, why=_STR)},
    quick={"type": "array", "items": _STR})

VISUALS = ["media", "stars", "waves", "city", "tunnel", "rain", "sun", "mandala", "bars", "bubbles"]
FX = ["zoom", "pan", "shake", "glitch", "pulse", "none"]
TRANS = ["cut", "fade", "slide", "flash"]
BOARD_SCHEMA = _obj(concept=_STR, scenes={"type": "array", "items": _obj(
    visual={"type": "string", "enum": VISUALS}, fx={"type": "string", "enum": FX}, transition={"type": "string", "enum": TRANS},
    color1=_STR, color2=_STR, caption=_STR)})

# ------------------------------------------------------------------ che do co ban
KEYS = {
    "vui": "vui|hanh phuc|tuyet voi|phan khoi|yeu doi|happy|haha|hihi|tot lam|on ap|may man",
    "buon": "buon|khoc|chia tay|that tinh|co don|mat mat|tui than|sad|nho nguoi yeu|dau long|te lam|chan doi",
    "chill": "chill|thu gian|nhe nhang|met|stress|ap luc|ngu|relax|yen binh|cang thang|binh yen|nghi ngoi",
    "nangluong": "nang luong|tap gym|the thao|chay bo|quay|party|sung|bung no|hung phan|tiec|dong luc",
    "langman": "yeu|crush|hen ho|lang man|nguoi yeu|tinh yeu|ngot ngao|valentine|ny",
    "hoainiem": "hoai niem|nho nha|ngay xua|ky niem|tuoi tho|hoi do|xua cu|nostalgia|nho truong",
    "suytu": "suy nghi|suy tu|trong rong|tap trung|hoc bai|lam viec|mong lung|lac loi|tuong lai|chan",
    "noiloan": "buc|tuc|gian|dien|ghet|noi loan|xa stress|cay cu|kho chiu|angry",
}
CRISIS = re.compile(r"tu tu\b|tu sat|muon chet|khong muon song|ket lieu|tu lam dau|tu hai|suicid|kill myself|bien mat mai mai")
SONGS = {
    "vui": ["Hai Phút Hơn Phao", "Happy Pharrell Williams", "See Tình Hoàng Thùy Linh", "Uptown Funk Bruno Mars", "Levitating Dua Lipa", "Dynamite BTS", "Can't Stop the Feeling Justin Timberlake", "Shake It Off Taylor Swift"],
    "buon": ["Someone Like You Adele", "Có Chàng Trai Viết Lên Cây Phan Mạnh Quỳnh", "Let Her Go Passenger", "Nàng Thơ Hoàng Dũng", "Fix You Coldplay", "Someone You Loved Lewis Capaldi", "When I Was Your Man Bruno Mars", "Hơn Cả Yêu Đức Phúc"],
    "chill": ["Bài Này Chill Phết Đen", "Sunflower Post Malone", "Đi Về Nhà Đen", "Banana Pancakes Jack Johnson", "Better Together Jack Johnson", "Coffee beabadoobee", "Lối Nhỏ Đen", "Best Part Daniel Caesar"],
    "nangluong": ["Blinding Lights The Weeknd", "Thunder Imagine Dragons", "Believer Imagine Dragons", "Titanium David Guetta", "Stronger Kanye West", "Lose Yourself Eminem", "Hãy Trao Cho Anh Sơn Tùng M-TP", "Eye of the Tiger Survivor"],
    "langman": ["Perfect Ed Sheeran", "Nơi Này Có Anh Sơn Tùng M-TP", "All of Me John Legend", "Just the Way You Are Bruno Mars", "Ánh Nắng Của Anh Đức Phúc", "Lover Taylor Swift", "Bước Qua Nhau Vũ", "Until I Found You Stephen Sanchez"],
    "hoainiem": ["Yesterday The Beatles", "Photograph Ed Sheeran", "Hotel California Eagles", "Take On Me a-ha", "Dancing Queen ABBA", "Lạ Lùng Vũ", "Every Breath You Take The Police", "Wonderwall Oasis"],
    "suytu": ["Experience Ludovico Einaudi", "Bước Qua Mùa Cô Đơn Vũ", "Fade Into You Mazzy Star", "Space Song Beach House", "Nuvole Bianche Ludovico Einaudi", "Trốn Tìm Đen", "Holocene Bon Iver", "The Night We Met Lord Huron"],
    "noiloan": ["In the End Linkin Park", "Smells Like Teen Spirit Nirvana", "Numb Linkin Park", "bad guy Billie Eilish", "Boulevard of Broken Dreams Green Day", "HUMBLE. Kendrick Lamar", "good 4 u Olivia Rodrigo", "Bring Me To Life Evanescence"],
}
SAY = {
    "vui": ["Nghe vui ghê! Giữ năng lượng này nhé, mình chọn vài thứ cho bạn quẩy tiếp 😄", "Tuyệt! Ngày đẹp thì phải có nhạc đẹp, thử mấy bài này nha."],
    "buon": ["Mình nghe bạn đây. Buồn một chút cũng không sao, để nhạc ngồi cạnh bạn nhé 🫂", "Ôm bạn một cái. Mình chọn vài thứ nhẹ nhàng, muốn kể thêm thì mình vẫn ở đây."],
    "chill": ["Hôm nay mình thả lỏng thôi nhé 🍃 Vài thứ nhẹ nhàng cho bạn đây.", "Nghe như bạn cần nghỉ một chút. Hít sâu, bật nhạc, rồi tính tiếp."],
    "nangluong": ["Bật hết công suất luôn ⚡ Danh sách này không cho bạn ngồi yên đâu!", "Đúng tinh thần! Nhạc nhanh, phim nhanh, đi thôi."],
    "langman": ["Ui, tim ai đang rung rinh thế 💞 Mấy bài này hợp lắm nè.", "Không khí yêu đương đây rồi. Mình chọn vài thứ ngọt ngào nhé."],
    "hoainiem": ["Có những ngày chỉ muốn quay về hồi đó 📼 Mình cùng nghe lại nhé.", "Ký ức mà có nhạc nền thì đẹp hơn hẳn. Thử mấy thứ này xem."],
    "suytu": ["Đầu óc đang bay xa rồi 🌌 Mình chọn vài thứ hợp để nghĩ cho thông.", "Cứ từ từ thôi, không cần có câu trả lời ngay. Nghe chút gì đó nhé."],
    "noiloan": ["Bực thì xả ra cho nhẹ người 🔥 Vặn to lên nào!", "Mình hiểu, có lúc chỉ muốn hét lên. Để mấy bài này hét giúp bạn."],
}
QUICK_MOOD = ["Mình đang vui 😄", "Hơi buồn 🥀", "Chỉ muốn chill 🍃", "Gợi ý hết luôn ✨"]
NOT_A_TITLE = {"gi", "nhac", "gi do", "nhac gi", "gi day", "bay gio", "mot bai", "nhac di", "gi bay gio"}


def plain(s):
    s = unicodedata.normalize("NFD", str(s or "").lower().replace("đ", "d"))
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def detect_mood(text):
    t = re.sub(r"[^a-z0-9 ]+", " ", plain(text))
    t = re.sub(r"\b(?:khong|ko|chang|het|dung) (vui|buon|yeu|on|met|chan)\b", lambda m: " buon " if m.group(1) in ("vui", "on") else " ", t)
    score = {m: len(re.findall(rf"\b(?:{k})\b", t)) for m, k in KEYS.items()}
    best = max(score, key=score.get)
    return best if score[best] else None


def basic_reply(msgs, hour):
    """Tra loi theo luat: nhan tam trang, y muon (nhac / phim / tat ca) va ten bai hat."""
    text = msgs[-1]["content"]
    t = plain(text)
    if CRISIS.search(t):
        return {"reply": "Cảm ơn bạn đã nói ra điều này. Bạn không phải chịu đựng một mình đâu. Nếu bạn đang gặp nguy hiểm, hãy gọi 115 ngay, "
                         "hoặc gọi cho một người bạn tin tưởng và nhờ họ ở cạnh bạn lúc này. Mình chỉ là AI nên không thay được họ, nhưng bạn muốn kể gì mình cũng nghe.",
                "mood": "buon", "songs": [], "films": [], "quick": ["Mình muốn kể thêm", "Cho mình nhạc thật nhẹ"]}
    before = next((x for x in (detect_mood(m["content"]) for m in reversed(msgs[:-1]) if m["role"] == "user") if x), None)
    mood = detect_mood(text)
    every = re.search(r"goi y het|tat ca|gi cung duoc|sao cung duoc|tuy ban|het luon", t)
    film = re.search(r"phim|xem gi|trailer|movie|anime", t)
    music = re.search(r"nhac|nghe|bai hat|playlist|song|ca khuc", t)
    if not (mood or every or film):
        m = re.search(r"(?:mở|nghe|phát|bật|tìm|play)\s+(?:cho mình\s+|giúp mình\s+)?(?:bài hát\s+|bài\s+|nhạc của\s+|nhạc\s+)?[\"“]?(.{2,60}?)[\"”]?(?:\s+(?:đi|nhé|nha|với|nào))*[.!?\s]*$", text, re.I)
        q = m.group(1).strip() if m else ""
        if q and plain(q) not in NOT_A_TITLE and not plain(q).startswith("gi "):
            return {"reply": f"Có ngay! Mình tìm “{q}” cho bạn nè 🎧", "mood": None, "songs": [], "search": q, "films": [],
                    "quick": ["Gợi ý phim cho mình", "Gợi ý hết luôn ✨"]}
    if not (mood or every or film or music):
        if before and re.search(r"tuong tu|them|nua|khac|doi", t):
            mood, every = before, True
        else:
            hi = re.search(r"\b(chao|hello|hi|hey|alo)\b", t)
            return {"reply": ("Chào bạn! Nay tâm trạng bạn như nào?" if hi else "Mình nghe đây! Nói mình biết hôm nay bạn thấy sao nhé.")
                             + " Muốn nghe gì, xem gì, hay để mình gợi ý hết luôn?", "mood": None, "songs": [], "films": [], "quick": QUICK_MOOD}
    mood = mood or before or insights.moods_payload(hour)["default"]
    both = every or not (film or music)
    songs = random.sample(SONGS[mood], 6) if music or both else []
    picks = random.sample(films.FILMS[mood], 4) if film or both else []
    return {"reply": random.choice(SAY[mood]), "mood": mood, "songs": songs, "films": [{"title": f["title"], "why": f["why"]} for f in picks],
            "quick": ["Đổi gợi ý khác", "Chỉ nhạc thôi", "Chỉ phim thôi"]}


# ------------------------------------------------------------------ goi Claude (co gioi han)
_lock, _day, _hits = threading.Lock(), {"d": "", "n": 0}, {}
_client = None


def allow(who):
    now, today = time.time(), time.strftime("%Y-%m-%d", time.gmtime())
    with _lock:
        if _day["d"] != today:
            _day.update(d=today, n=0)
            _hits.clear()
        recent = [x for x in _hits.get(who, []) if now - x < 600]
        if _day["n"] >= DAILY_CAP or len(recent) >= USER_CAP:
            return False
        _hits[who] = recent + [now]
        _day["n"] += 1
        return True


def ai_ready():
    return bool(anthropic and os.getenv("ANTHROPIC_API_KEY", "").strip())


def ask_claude(system, messages, schema, max_tokens=4000):
    """Tra ve dict dung schema; None khi loi / bi tu choi, de ben goi dung che do co ban."""
    global _client
    if _client is None:
        _client = anthropic.Anthropic(timeout=45.0, max_retries=1)
    kw = {"model": MODEL, "max_tokens": max_tokens, "system": system, "messages": messages,
          "output_config": {"effort": "low", "format": {"type": "json_schema", "schema": schema}}}
    try:
        if MODEL.startswith(("claude-opus-5", "claude-fable-5", "claude-sonnet-5-5")):
            r = _client.beta.messages.create(betas=["server-side-fallback-2026-07-01"], fallbacks="default", **kw)
        else:
            r = _client.messages.create(**kw)
        if r.stop_reason in ("refusal", "max_tokens"):
            print(f"[AI] dung som: {r.stop_reason}")
            return None
        return json.loads(next(b.text for b in r.content if b.type == "text"))
    except anthropic.AuthenticationError:
        print("[AI] ANTHROPIC_API_KEY khong hop le")
    except anthropic.RateLimitError:
        print("[AI] Claude dang gioi han luot goi")
    except anthropic.APIStatusError as e:
        print(f"[AI] loi API {e.status_code}: {e.message}")
    except anthropic.APIConnectionError:
        print("[AI] khong ket noi duoc toi Claude")
    except (StopIteration, ValueError):
        print("[AI] cau tra loi khong doc duoc")
    return None


def register(app, ns, find_film):
    jget, pool, dz_track, dz = ns["jget"], ns["API_POOL"], ns["dz_track"], ns["DZ"]

    def who():
        if session.get("uid"):
            return f"u{session['uid']}"
        return "ip" + (request.headers.get("X-Forwarded-For", "").split(",")[0].strip() or request.remote_addr or "?")

    def dz_search(q, n):
        return [x for x in (dz_track(t) for t in (jget(f"{dz}/search", {"q": q, "limit": n}, ttl=86400) or {}).get("data", [])) if x]

    def card(f):
        k = find_film(f["title"]) or {}
        return {"title": k.get("title") or f["title"], "year": k.get("year"), "genre": k.get("genre") or "", "yt": k.get("yt"), "why": f["why"]}

    @app.get("/api/ai/status")
    def ai_status():
        return jsonify(ai=ai_ready())

    @app.post("/api/ai/chat")
    def ai_chat():
        d = request.get_json(force=True, silent=True) or {}
        raw = d.get("messages") if isinstance(d.get("messages"), list) else []
        msgs = [{"role": m["role"], "content": m["content"].strip()[:1000]} for m in raw[-16:]
                if isinstance(m, dict) and m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str) and m["content"].strip()]
        while msgs and msgs[0]["role"] != "user":
            msgs.pop(0)
        if not msgs or msgs[-1]["role"] != "user":
            return jsonify(error="Bạn chưa nhập gì"), 400
        try:
            hour = int(d.get("hour")) % 24
        except (TypeError, ValueError):
            hour = 20
        out, engine = None, "basic"
        if ai_ready() and allow(who()):
            playing = str(d.get("playing") or "")[:160]
            ctx = f"[Bây giờ là {hour} giờ ở chỗ người dùng." + (f" Họ đang nghe: {playing}." if playing else "") + "]"
            last = {"role": "user", "content": [{"type": "text", "text": ctx}, {"type": "text", "text": msgs[-1]["content"]}]}
            a = ask_claude(SYSTEM, msgs[:-1] + [last], CHAT_SCHEMA)
            if a:
                engine = "claude"
                out = {"reply": a["reply"], "mood": None if a["mood"] == "khong_ro" else a["mood"], "films": a["films"][:5], "quick": a["quick"][:4],
                       "songs": [f"{s['title']} {s['artist']}" for s in a["music"][:8]]}
        if out is None:
            out = basic_reply(msgs, hour)
        if out.get("search"):
            found = dz_search(out["search"], 6)
        else:
            found = [x for f in [pool.submit(dz_search, q, 1) for q in out["songs"]] for x in f.result()]
        tracks = list({x["key"]: x for x in found}.values())
        return jsonify(reply=out["reply"], mood=out["mood"], tracks=tracks, films=[card(f) for f in out["films"]], quick=out["quick"], engine=engine)

    @app.post("/api/ai/storyboard")
    def ai_storyboard():
        """Kich ban music video. Khong co AI -> trinh duyet tu dung dao dien theo nhip."""
        d = request.get_json(force=True, silent=True) or {}
        try:
            n, dur = max(2, min(40, int(d.get("count") or 8))), max(1, min(900, float(d.get("duration") or 30)))
            media = max(0, min(60, int(d.get("media") or 0)))
        except (TypeError, ValueError):
            return jsonify(error="Dữ liệu không hợp lệ"), 400
        if not ai_ready() or not allow(who()):
            return jsonify(ai=False, scenes=[])
        energy = [round(float(x), 2) for x in (d.get("energy") or [])[:40] if isinstance(x, (int, float))]
        brief = {"ten_bai": str(d.get("title") or "")[:100], "y_tuong": str(d.get("idea") or "")[:600], "tam_trang": str(d.get("mood") or "")[:40],
                 "loi_bai_hat": str(d.get("lyrics") or "")[:3000], "so_canh": n, "do_dai_giay": round(dur),
                 "nang_luong_tung_canh_0_den_1": energy, "so_anh_video_nguoi_dung_co": media}
        a = ask_claude("Bạn là đạo diễn music video. Viết kịch bản gồm đúng so_canh cảnh theo thứ tự thời gian cho bài nhạc trong JSON. "
                       "Chọn visual 'media' cho phần lớn cảnh nếu người dùng có ảnh hoặc video; nếu không có thì không dùng 'media'. "
                       "Cảnh năng lượng cao hợp với fx mạnh và chuyển cảnh nhanh. color1, color2 là mã hex #rrggbb, giữ bảng màu thống nhất cả video. "
                       "caption là câu chữ hiện trên màn hình: nếu có loi_bai_hat thì chia nguyên văn theo thứ tự, nếu không thì viết câu ngắn hoặc để trống. "
                       "concept là ý tưởng trong một câu tiếng Việt.",
                       [{"role": "user", "content": json.dumps(brief, ensure_ascii=False)}], BOARD_SCHEMA, 12000)
        if not a:
            return jsonify(ai=False, scenes=[])
        ok = re.compile(r"#[0-9a-fA-F]{6}")
        scenes = [{**s, "caption": s["caption"][:160], "color1": s["color1"] if ok.fullmatch(s["color1"]) else "#7c5cff",
                   "color2": s["color2"] if ok.fullmatch(s["color2"]) else "#ff5fa2"} for s in a["scenes"][:n]]
        return jsonify(ai=True, concept=a["concept"][:300], scenes=scenes)
