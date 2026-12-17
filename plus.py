"""SoundWave Plus: phim + trailer, anh / video nghe si, va cac API cua Ban AI."""
import html
import json
import os
import re
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote, quote_plus

from flask import jsonify, request

import films
import friend
import insights

_YT_ID = re.compile(r"[A-Za-z0-9_-]{11}")
_BY_TITLE = {insights.norm(f["title"]): f for f in films.ALL}
_MEDIA_POOL = ThreadPoolExecutor(max_workers=6, thread_name_prefix="soundwave-media")

# KinoCheck tra ten the loai lan tieng Duc -> doi sang tieng Viet
KINO_GENRES = {
    "Action": "Hành động", "Komödie": "Hài", "Comedy": "Hài", "Drama": "Chính kịch", "Horror": "Kinh dị", "Thriller": "Giật gân",
    "Science Fiction": "Viễn tưởng", "Fantasy": "Kỳ ảo", "Animation": "Hoạt hình", "Abenteuer": "Phiêu lưu", "Adventure": "Phiêu lưu",
    "Romance": "Lãng mạn", "Liebesfilm": "Lãng mạn", "Familie": "Gia đình", "Family": "Gia đình", "Krimi": "Tội phạm", "Crime": "Tội phạm",
    "Musik": "Âm nhạc", "Music": "Âm nhạc", "Superhero": "Siêu anh hùng", "Sport": "Thể thao", "Historie": "Lịch sử", "History": "Lịch sử",
    "Dokumentarfilm": "Tài liệu", "Documentary": "Tài liệu", "Mystery": "Bí ẩn", "Kriegsfilm": "Chiến tranh", "War": "Chiến tranh", "Western": "Cao bồi",
}


def _clean(s, n):
    return re.sub(r"[\x00-\x1f]+", " ", str(s or "")).strip()[:n]


def find_film(title):
    return _BY_TITLE.get(insights.norm(title))


def register(app, ns):
    jget, db, dz, yt_budget = ns["jget"], ns["db"], ns["DZ"], ns["yt_budget"]
    wd, commons = "https://www.wikidata.org/w/api.php", "https://commons.wikimedia.org/w/api.php"

    with app.app_context():
        db().executescript("CREATE TABLE IF NOT EXISTS media_cache(key TEXT PRIMARY KEY, data TEXT NOT NULL, ts DOUBLE PRECISION NOT NULL)")
        db().commit()

    # ---- cache trong DB: moi lan tim YouTube ton quota nen giu lai qua cac lan khoi dong
    def yt_search(q, n):
        """Danh sach video nhung duoc; None neu chua co key / het quota / loi."""
        key = "yt:" + q.casefold()
        r = db().execute("SELECT data, ts FROM media_cache WHERE key=?", (key,)).fetchone()
        if r and time.time() - r["ts"] < 86400 * 30:
            return json.loads(r["data"])
        api_key = os.getenv("YOUTUBE_API_KEY", "").strip()
        if not api_key or not yt_budget():
            return None
        j = jget("https://www.googleapis.com/youtube/v3/search", {
            "part": "snippet", "q": q, "type": "video", "maxResults": n, "videoEmbeddable": "true", "key": api_key}, ttl=3600)
        if j is None:
            return None
        out = [{"id": i["id"]["videoId"], "title": html.unescape(i["snippet"]["title"]), "channel": html.unescape(i["snippet"]["channelTitle"])}
               for i in j.get("items", []) if _YT_ID.fullmatch((i.get("id") or {}).get("videoId") or "")]
        db().execute("INSERT INTO media_cache(key, data, ts) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET data=excluded.data, ts=excluded.ts",
                     (key, json.dumps(out), time.time()))
        db().commit()
        return out

    # ---------------------------------------------------------------- phim
    @app.get("/api/plus/films")
    def plus_films():
        mood = request.args.get("mood", "").strip().lower()
        if mood and mood not in insights.MOODS:
            return jsonify(error="Tâm trạng không hợp lệ"), 400
        return jsonify(moods={k: {**insights.MOODS[k], "films": films.FILMS.get(k, [])} for k in ([mood] if mood else insights.MOODS)},
                       full=films.FULL)

    @app.get("/api/plus/trailer")
    def plus_trailer():
        title = _clean(request.args.get("t"), 150)
        if not title:
            return jsonify(error="Tên phim không hợp lệ"), 400
        url = "https://www.youtube.com/results?search_query=" + quote_plus(title + " official trailer")
        f = find_film(title)
        if f and f["yt"]:
            return jsonify(video_id=f["yt"], search_url=url, need_key=False)
        r = yt_search(title + (f" {f['year']}" if f else "") + " official trailer", 1)
        return jsonify(video_id=r[0]["id"] if r else None, search_url=url, need_key=not os.getenv("YOUTUBE_API_KEY", "").strip())

    @app.get("/api/plus/new-trailers")
    def plus_new_trailers():
        kind = "latest" if request.args.get("kind") == "latest" else "trending"
        try:
            page = max(1, min(100, int(request.args.get("page") or 1)))
        except ValueError:
            page = 1
        j = jget(f"https://api.kinocheck.com/trailers/{kind}", {"language": "en", "limit": 48, "page": page}, ttl=3600)
        if j is None:
            return jsonify(error="Chưa tải được danh sách trailer mới"), 502
        items = []
        for k, t in j.items():
            if k == "_metadata" or not isinstance(t, dict) or not _YT_ID.fullmatch(t.get("youtube_video_id") or ""):
                continue
            full = t.get("title") or ""
            name = re.split(r"\s+(?:Official|Final|Teaser|Trailer|Exclusive|Clip|Featurette)\b", full, maxsplit=1, flags=re.I)[0].strip(" -|:")
            items.append({"title": name or full, "full_title": full, "yt": t["youtube_video_id"], "views": t.get("views") or 0,
                          "genres": list(dict.fromkeys(KINO_GENRES.get(g, g) for g in (t.get("genres") or [])))[:3], "published": (t.get("published") or "")[:10]})
        meta = j.get("_metadata") or {}
        return jsonify(items=items, page=page, pages=min(100, meta.get("total_pages") or 1), total=meta.get("total_count") or len(items))

    # ---------------------------------------------------------------- anh / video nghe si
    def commons_photos(name):
        """Anh giay phep mo tren Wikimedia Commons; chi nhan thuc the la nghe si am nhac trung ten."""
        s = jget(wd, {"action": "wbsearchentities", "format": "json", "language": "en", "limit": 6, "search": name}, ttl=86400) or {}
        music = re.compile(r"sing|rapper|music|band|composer|producer|\bdj\b|duo|girl group|boy group|idol", re.I)
        work = re.compile(r"album|song\b|single|discography|tour|award", re.I)
        ent = next((x for x in s.get("search", []) if insights.norm(x.get("label")) == insights.norm(name)
                    and music.search(x.get("description") or "") and not work.search(x.get("description") or "")), None)
        if not ent:
            return []
        c = jget(wd, {"action": "wbgetclaims", "format": "json", "entity": ent["id"], "property": "P373"}, ttl=86400) or {}
        try:
            cat = c["claims"]["P373"][0]["mainsnak"]["datavalue"]["value"]
        except (KeyError, IndexError):
            return []
        sub = jget(commons, {"action": "query", "format": "json", "list": "categorymembers", "cmtype": "subcat", "cmlimit": 50,
                             "cmtitle": "Category:" + cat}, ttl=86400) or {}
        subs = [x["title"].split(":", 1)[1] for x in (sub.get("query") or {}).get("categorymembers", [])]
        years = sorted((x for x in subs if re.search(r"(?:19|20)\d\d", x)), key=lambda x: re.search(r"(?:19|20)\d\d", x).group(0), reverse=True)
        out, seen = [], set()
        for x in [cat] + years[:4]:
            j = jget(commons, {"action": "query", "format": "json", "prop": "imageinfo", "iiprop": "url|extmetadata|mime|size", "iiurlwidth": 640,
                               "generator": "categorymembers", "gcmtype": "file", "gcmlimit": 30, "gcmtitle": "Category:" + x}, ttl=86400) or {}
            for p in ((j.get("query") or {}).get("pages") or {}).values():
                ii = (p.get("imageinfo") or [{}])[0]
                if ii.get("mime") not in ("image/jpeg", "image/webp") or not ii.get("thumburl") or ii.get("width", 0) < 400 or p["title"] in seen:
                    continue
                if re.search(r"signature|logo|autograph|\bmap\b|chart|poster|cover", p["title"], re.I):
                    continue
                seen.add(p["title"])
                m = ii.get("extmetadata") or {}
                who = re.sub(r"<[^>]+>|\s+", " ", (m.get("Artist") or {}).get("value") or "").strip()[:80]
                out.append({"src": ii["thumburl"], "page": ii.get("descriptionurl"), "credit": who or "Wikimedia Commons",
                            "license": ((m.get("LicenseShortName") or {}).get("value") or "")[:40]})
            if len(out) >= 18:
                break
        return out[:18]

    def artist_clips(name):
        """Doan xem truoc MV chinh thuc tu iTunes (khong can key)."""
        j = jget("https://itunes.apple.com/search", {"term": name, "entity": "musicVideo", "limit": 25, "country": "VN"}, ttl=86400) or {}
        n = insights.norm(name)
        return [{"title": x.get("trackName"), "artist": x.get("artistName"), "video": x["previewUrl"], "year": (x.get("releaseDate") or "")[:4],
                 "poster": (x.get("artworkUrl100") or "").replace("100x100bb", "640x480bb"), "link": x.get("trackViewUrl")}
                for x in j.get("results", []) if x.get("previewUrl") and n and n in insights.norm(x.get("artistName"))][:10]

    def deezer_pics(name):
        s = jget(f"{dz}/search/artist", {"q": name, "limit": 3}, ttl=86400) or {}
        a = next((x for x in s.get("data", []) if insights.norm(x.get("name")) == insights.norm(name)), None)
        if not a:
            return []
        alb = jget(f"{dz}/artist/{a['id']}/albums", {"limit": 12}, ttl=86400) or {}
        pics = [{"src": x["cover_xl"], "page": x.get("link"), "label": x["title"]} for x in alb.get("data", []) if x.get("cover_xl")][:8]
        return ([{"src": a["picture_xl"], "page": a.get("link"), "label": a["name"]}] if a.get("picture_xl") else []) + pics

    @app.get("/api/plus/artist-media")
    def plus_artist_media():
        name = insights.primary_artist(_clean(request.args.get("name"), 80))
        if not name:
            return jsonify(error="Thiếu tên nghệ sĩ"), 400
        res = []
        for f in [_MEDIA_POOL.submit(fn, name) for fn in (commons_photos, artist_clips, deezer_pics)]:
            try:
                res.append(f.result())
            except Exception:  # mot nguon loi thi van tra cac nguon con lai
                app.logger.exception("artist-media")
                res.append([])
        # YouTube hay tra them video thoi trang chung chung: chi giu video co nhac ten nghe si
        who = insights.norm(" ".join(name.split()[:2]))
        style = [v for v in yt_search(f"{name} fashion outfits evolution", 15) or [] if who in insights.norm(v["title"] + " " + v["channel"])][:6]
        return jsonify(name=name, photos=res[0], clips=res[1], pics=res[2], style=style,
                       links={"youtube": "https://www.youtube.com/results?search_query=" + quote(name + " fashion outfits evolution")})

    friend.register(app, ns, find_film)
