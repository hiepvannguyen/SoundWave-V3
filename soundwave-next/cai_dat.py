"""Gắn SoundWave Next vào mã nguồn SoundWave V3.

Cách dùng: chép cả thư mục "soundwave-next" vào trong thư mục dự án rồi chạy
    python soundwave-next/cai_dat.py
Gỡ ra:
    python soundwave-next/cai_dat.py --go

Script chỉ chép 6 file mới vào thư mục static và thêm vài dòng vào index.html, sw.js.
Bản gốc của hai file đó được lưu trong soundwave-next/ban-goc.
"""
import re
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
JS = ["next-core.js", "next-skins.js", "next-links.js", "next-ai.js", "next-mv.js"]
FILES = ["next.css", *JS]
SKIP = {".git", "node_modules", "venv", ".venv", "__pycache__", "dist", "build", HERE.name}
A, B = "<!-- soundwave-next -->", "<!-- /soundwave-next -->"


def find(root, name, must):
    """Tìm file theo tên và nội dung, ưu tiên đường dẫn ngắn nhất."""
    hits = []
    for p in root.rglob(name):
        if SKIP & set(p.relative_to(root).parts[:-1]):
            continue
        try:
            if must in p.read_text(encoding="utf-8"):
                hits.append(p)
        except (UnicodeDecodeError, OSError):
            pass
    return sorted(hits, key=lambda p: (len(p.parts), str(p)))


def write(path, text, root):
    bak = HERE / "ban-goc" / path.relative_to(root)
    if not bak.exists():
        bak.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, bak)
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(text)


def read(path):
    with open(path, encoding="utf-8", newline="") as f:
        return f.read()


def clean_html(s):
    return re.sub(r"[ \t]*" + re.escape(A) + r".*?" + re.escape(B) + r"\r?\n?", "", s, flags=re.S)


def clean_sw(s):
    s = re.sub(r"'/static/next[\w-]*\.(?:js|css)',\s*", "", s)
    return re.sub(r"(const CACHE = '[^']*?)-next\d*'", r"\1'", s)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    undo = "--go" in sys.argv
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    root = Path(args[0]).resolve() if args else Path.cwd()
    if root == HERE:
        root = HERE.parent
    app = find(root, "app.js", "SoundWave")
    app = [p for p in app if (p.parent / "mvmaker.js").exists()]
    if not app:
        sys.exit(f"Không thấy app.js và mvmaker.js của SoundWave trong {root}.\nHãy chạy lại: python cai_dat.py <đường dẫn thư mục dự án>")
    static = app[0].parent
    pages = find(root, "index.html", "/static/mvmaker.js")
    if not pages:
        sys.exit("Không thấy index.html có dòng nạp /static/mvmaker.js, nên mình dừng lại và chưa sửa gì.")

    for page in pages:
        old = read(page)
        nl = "\r\n" if "\r\n" in old else "\n"
        s = clean_html(old)
        if not undo:
            head = f'{A}<link rel="stylesheet" href="/static/next.css">{B}{nl}'
            body = A + nl + nl.join(f'<script src="/static/{f}"></script>' for f in JS) + nl + B + nl
            if "</head>" not in s:
                sys.exit(f"{page} không có </head>, mình dừng lại và chưa sửa gì.")
            s = s.replace("</head>", head + "</head>", 1)
            m = re.search(r'<script src="/static/mvmaker\.js"[^>]*></script>[ \t]*\r?\n?', s)
            if not m:
                sys.exit(f"{page} nạp mvmaker.js theo cách khác, mình dừng lại và chưa sửa gì.")
            s = s[: m.end()] + ("" if m.group().endswith("\n") else nl) + body + s[m.end():]
        if s != old:
            write(page, s, root)
        print(("Đã gỡ khỏi " if undo else "Đã gắn vào ") + str(page.relative_to(root)))

    for sw in find(root, "sw.js", "soundwave-v"):
        old = read(sw)
        s = clean_sw(old)
        if not undo:
            s = re.sub(r"(const CACHE = '[^']*)'", r"\1-next1'", s, count=1)
            add = " ".join(f"'/static/{f}'," for f in FILES)
            s = s.replace("'/static/icon.svg'", add + " '/static/icon.svg'", 1)
        if s != old:
            write(sw, s, root)
        print(("Đã trả lại " if undo else "Đã cập nhật ") + str(sw.relative_to(root)))

    for f in FILES:
        if undo:
            (static / f).unlink(missing_ok=True)
        else:
            shutil.copy2(HERE / "static" / f, static / f)
    print(f"{'Đã xoá' if undo else 'Đã chép'} {len(FILES)} file {'khỏi' if undo else 'vào'} {static.relative_to(root)}")
    if not undo:
        print("\nXong. Chạy thử trên máy, rồi đưa lên GitHub:\n  git add -A\n  git commit -m \"Thêm SoundWave Next\"\n  git push\nRender sẽ tự cập nhật nếu bạn đang bật Auto-Deploy.")


if __name__ == "__main__":
    main()
