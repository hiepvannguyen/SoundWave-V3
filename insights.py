"""Kho goi y: phong cach bai nhac, gu an mac nghe si, phim hop tam trang.
Du lieu bien soan san (khong goi API ngoai) nen chay nhanh, on dinh tren Render."""
import re
import unicodedata
import urllib.parse

VI_RE = re.compile(r"[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]", re.I)


def norm(s):
    s = unicodedata.normalize("NFD", (s or "").lower().replace("đ", "d"))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "", s)


LABELS = {"pop": "Pop", "hiphop": "Hip-hop / Rap", "rock": "Rock", "edm": "EDM / Electronic", "rnb": "R&B / Soul",
          "jazz": "Jazz / Blues", "classical": "Cổ điển", "latin": "Latin", "reggae": "Reggae", "metal": "Metal",
          "alt": "Alternative / Indie", "lofi": "Lo-fi / Chill", "kpop": "K-Pop / Asian pop", "vpop": "V-Pop / Ballad",
          "acoustic": "Acoustic / Folk", "ambient": "Ambient / Soundtrack"}

_RULES = [("k-pop|kpop|j-pop|asian", "kpop"), ("hip|rap|trap|drill", "hiphop"), ("metal|hardcore", "metal"),
          ("rock|punk|grunge", "rock"), ("lo-fi|lofi|chill", "lofi"),
          ("electro|edm|house|techno|dance|dubstep|trance|drum|club", "edm"), ("r&b|rnb|soul|funk|gospel", "rnb"),
          ("jazz|blues|swing", "jazz"), ("classic|opera|orchestr", "classical"),
          ("latin|reggaeton|salsa|bachata|samba", "latin"), ("reggae|dancehall|ska", "reggae"),
          ("alternative|indie|experimental", "alt"), ("acoustic|folk|country|singer", "acoustic"),
          ("ambient|soundtrack|film|game|new age|meditation", "ambient"), ("pop|variet", "pop")]


def bucket_for(genre, title="", artist=""):
    g = (genre or "").lower()
    b = next((k for pat, k in _RULES if re.search(pat, g)), "")
    if VI_RE.search(f"{title} {artist}") and b in ("", "pop", "alt", "acoustic", "ambient"):
        return "vpop"
    return b or "pop"


# --------------------------------------------------------------- PHONG CACH / TINH THAN BAI NHAC
def _v(title, spirit, feelings, keywords, when, tip):
    return {"title": title, "spirit": spirit, "feelings": feelings, "keywords": keywords, "when": when, "tip": tip}


VIBES = {
    "pop": _v("Rực rỡ, dễ chạm, hát theo được ngay",
              "Pop là tinh thần của sự kết nối: giai điệu bắt tai, lời gần gũi để ai cũng hát theo được. Bài pop thường kể chuyện yêu, vui, lớn lên bằng tông màu sáng.",
              ["Vui", "Tự tin", "Hào hứng"], ["bắt tai", "đại chúng", "tươi sáng", "điệp khúc"],
              ["Đi làm buổi sáng", "Dọn nhà", "Đi chơi cùng bạn"], "Mở to khi cần nạp năng lượng, hát theo luôn cho đã."),
    "hiphop": _v("Kể thật, sống thật, nhịp mạnh",
                 "Hip-hop là tiếng nói của đường phố: nhịp beat nặng, flow sắc và lời kể chuyện đời thật, đôi khi là tham vọng, đôi khi là đấu tranh. Tinh thần cốt lõi là bản lĩnh và chất riêng.",
                 ["Tự tin", "Quyết tâm", "Bản lĩnh"], ["flow", "beat nặng", "đường phố", "thái độ"],
                 ["Tập gym", "Đi bộ một mình", "Trước buổi thuyết trình lớn"], "Nghe kỹ lời — đó mới là phần đáng giá nhất của bài rap."),
    "rock": _v("Thẳng, nóng, không giả vờ",
               "Rock sinh ra từ sự bứt phá: guitar gắt, trống dồn, giọng hát thật. Nó nói về tự do, nổi loạn và cả những nỗi đau không muốn che giấu.",
               ["Mạnh mẽ", "Bùng nổ", "Tự do"], ["guitar", "trống dồn", "nổi loạn", "live"],
               ["Lái xe đường dài", "Xả stress sau giờ làm", "Buổi tập band"], "Bật loa ngoài hoặc tai nghe tốt, rock hay nhất khi nghe được tầng bass và guitar."),
    "edm": _v("Nhịp dâng — đèn, đám đông, giải phóng",
              "Electronic/EDM là nghệ thuật xây cao trào: build-up, drop rồi bùng nổ. Tinh thần của nó là hoà vào đám đông, quên mình và nhảy.",
              ["Phấn khích", "Giải phóng", "Bùng nổ"], ["drop", "build-up", "festival", "synth"],
              ["Chuẩn bị đi party", "Chạy bộ", "Dọn dẹp thật nhanh"], "Tăng âm lượng ở đoạn build-up để cảm nhận cú drop."),
    "rnb": _v("Mượt, riêng tư, đầy cảm xúc",
              "R&B/Soul đặt cảm xúc lên trên hết: giọng hát nhiều sắc thái, nhịp chậm quyến rũ, lời thì thầm về tình yêu, khao khát và tổn thương.",
              ["Lãng mạn", "Quyến rũ", "Sâu lắng"], ["groove", "giọng hát", "chậm rãi", "đêm"],
              ["Buổi tối ở nhà", "Hẹn hò", "Nấu ăn một mình"], "Hợp nhất với tai nghe tốt và đèn vàng dịu."),
    "jazz": _v("Ngẫu hứng, tinh tế, ấm như quán nhỏ",
               "Jazz là cuộc trò chuyện giữa các nhạc cụ: ngẫu hứng, bất ngờ, đầy tinh tế. Nó mang tinh thần thư thái nhưng không đơn giản.",
               ["Thư thái", "Tinh tế", "Ấm áp"], ["ngẫu hứng", "saxophone", "swing", "quán nhỏ"],
               ["Cà phê buổi sáng", "Làm việc sáng tạo", "Bữa tối nhẹ nhàng"], "Nghe thử phần solo — đó là nơi nghệ sĩ kể chuyện riêng của họ."),
    "classical": _v("Trang trọng, sâu, thời gian chậm lại",
                    "Nhạc cổ điển xây cảm xúc bằng cấu trúc và hoà âm: có thể trầm tư, hùng tráng hoặc dịu dàng. Nó mời bạn nghe chậm và tập trung.",
                    ["Tĩnh tại", "Tập trung", "Xúc động"], ["dàn nhạc", "hoà âm", "chương", "thanh lịch"],
                    ["Học bài, làm việc sâu", "Trước khi ngủ", "Ngày mưa"], "Nghe nguyên một chương không bỏ giữa chừng để thấy được 'câu chuyện' của nó."),
    "latin": _v("Nóng, nhảy, đầy sức sống",
                "Latin là nhịp điệu của lễ hội: bộ gõ sôi động, giai điệu nồng nàn, lời tình yêu và niềm vui sống. Tinh thần là nhảy trước, nghĩ sau.",
                ["Sôi động", "Nồng nhiệt", "Vui"], ["nhịp nhảy", "bộ gõ", "mùa hè", "nồng nàn"],
                ["Tiệc ngoài trời", "Nấu ăn cuối tuần", "Đi biển"], "Đừng ngại nhún nhảy — nhạc Latin được làm ra để chuyển động."),
    "reggae": _v("Chậm rãi, ấm, nhẹ như gió biển",
                 "Reggae mang nhịp lệch đặc trưng và thông điệp hoà bình, tự do, yêu thương. Nghe để thả lỏng, sống chậm lại.",
                 ["Thanh thản", "Lạc quan", "Dễ chịu"], ["offbeat", "hoà bình", "nắng", "biển"],
                 ["Chiều cuối tuần", "Đi picnic", "Thư giãn sau căng thẳng"], "Hợp với nắng và đồ uống mát — hãy chậm lại một chút."),
    "metal": _v("Dữ dội, nặng, bùng nổ cảm xúc",
                "Metal đẩy âm thanh tới giới hạn: guitar méo, trống nhanh, giọng gào. Đằng sau sự dữ dội là nơi xả những cảm xúc nặng nhất, nhiều khi là cách chữa lành.",
                ["Giận dữ", "Mạnh mẽ", "Giải toả"], ["riff", "double bass", "gầm", "bóng tối"],
                ["Tập thể thao cường độ cao", "Khi bực bội", "Cần dồn sức"], "Nếu thấy nặng đầu, hạ âm lượng — metal không cần lớn mới có lực."),
    "alt": _v("Khác biệt, nội tâm, không đi đường thẳng",
              "Alternative/Indie đi chệch dòng chính: âm thanh thử nghiệm, lời thật và nhiều lớp nghĩa. Tinh thần là chân thật hơn bóng bẩy.",
              ["Suy tư", "Chân thật", "Hơi buồn nhẹ"], ["indie", "nội tâm", "thử nghiệm", "phòng thu nhỏ"],
              ["Đi tàu/xe buýt", "Chiều mưa", "Viết lách"], "Nghe nguyên album theo thứ tự, indie thường kể chuyện xuyên suốt."),
    "lofi": _v("Êm, ấm, như một chiều mưa trong phòng",
               "Lo-fi cố ý để lại tiếng rè, nhịp chậm và giai điệu đơn giản như một cái ôm nhẹ. Nó giúp tâm trí dịu lại và tập trung.",
               ["Bình yên", "Tập trung", "Hoài niệm nhẹ"], ["rè nhẹ", "mưa", "học bài", "chill"],
               ["Học và làm việc", "Đêm khuya", "Trời mưa"], "Để nền ở âm lượng thấp, nó hiệu quả nhất khi gần như không để ý."),
    "kpop": _v("Bóng bẩy, đồng bộ, năng lượng tràn",
               "K-pop là sự kết hợp hoàn hảo giữa âm nhạc, vũ đạo và hình ảnh: nhiều đoạn chuyển, hook mạnh, đội hình bắt mắt. Tinh thần là nỗ lực và toả sáng.",
               ["Hào hứng", "Rực rỡ", "Tràn năng lượng"], ["vũ đạo", "hook", "concept", "đồng bộ"],
               ["Tập nhảy", "Đi học/đi làm", "Cổ vũ bạn bè"], "Xem kèm MV để thấy hết concept và vũ đạo."),
    "vpop": _v("Lời Việt thấm, giai điệu dễ đi vào lòng",
               "V-Pop và ballad Việt nổi bật ở lời ca giàu hình ảnh, kể chuyện tình yêu, ký ức và những điều chưa nói. Tinh thần là chân tình và dễ đồng cảm.",
               ["Lãng mạn", "Hoài niệm", "Man mác"], ["ballad", "tình ca", "lời Việt", "ký ức"],
               ["Chiều muộn", "Đi xe một mình", "Đêm mưa"], "Bật tab Lời bài hát để đọc theo — nhiều câu đáng lưu lại."),
    "acoustic": _v("Mộc, gần, như người bạn ngồi cạnh",
                   "Acoustic/Folk giữ nhạc cụ thật và giọng hát gần như không qua chỉnh sửa. Tinh thần là chân thành và giản dị.",
                   ["Ấm áp", "Chân thành", "Bình yên"], ["guitar mộc", "kể chuyện", "giản dị", "đồng quê"],
                   ["Buổi sáng chậm", "Đi du lịch", "Quây quần bên bạn bè"], "Rất hợp để nghe ngoài trời hoặc cạnh cửa sổ."),
    "ambient": _v("Rộng, chậm, như một không gian để thở",
                  "Ambient và nhạc phim tạo bầu không khí hơn là giai điệu: chậm, rộng, nhiều khoảng lặng. Tinh thần là thả trôi và quan sát.",
                  ["Tĩnh lặng", "Mơ màng", "Tập trung"], ["không gian", "khoảng lặng", "điện ảnh", "thiền"],
                  ["Thiền, ngủ", "Làm việc tập trung", "Đêm khuya"], "Đeo tai nghe và tắt bớt thông báo để thả mình vào."),
}


# --------------------------------------------------------------- GU AN MAC
def _a(name, headline, sig, p, m, l, outfits, when):
    return {"name": name, "headline": headline, "signature": sig, "brands": {"premium": p, "mid": m, "local": l},
            "outfits": [{"name": n, "pieces": ps, "when": w} for n, ps, w in outfits], "when": when}


ARCH = {
    "pop": _a("Pop Chic", "Màu sáng, phom gọn, điểm nhấn lấp lánh",
              ["Áo crop/babytee pastel", "Chân váy xếp ly hoặc quần ống suông", "Sneaker trắng", "Phụ kiện ánh kim"],
              ["Versace", "Moschino", "Miu Miu"], ["Zara", "H&M", "Mango", "Converse"], ["Ivy moda", "Canifa", "Teelab"],
              [("Pop ban ngày", ["Babytee pastel", "Chân váy xếp ly", "Sneaker trắng", "Kẹp tóc ánh kim"], "Cà phê cuối tuần, dạo phố với bạn"),
               ("Concert glam", ["Áo sequin", "Jeans ống suông", "Boots", "Khuyên tai lớn"], "Đi concert, tiệc sinh nhật")],
              ["Cuối tuần dạo phố", "Sinh nhật, tiệc nhẹ", "Chụp ảnh, quay video"]),
    "hiphop": _a("Streetwear Hip-hop", "Oversized, logo rõ, sneaker là nhân vật chính",
                 ["Hoodie/áo thun oversized", "Quần cargo hoặc jeans rộng", "Sneaker nổi bật", "Dây chuyền, mũ bucket/cap"],
                 ["Off-White", "Fear of God", "Amiri", "Palm Angels"], ["Nike", "Adidas", "Carhartt WIP", "Stüssy", "Dickies"],
                 ["Dirty Coins", "Degrey", "Teelab", "Bad Habits"],
                 [("Street cơ bản", ["Hoodie oversized", "Quần cargo", "Sneaker chunky", "Cap"], "Đi chơi, đi học, cafe"),
                  ("Layer lạnh", ["Áo khoác bomber", "Áo thun dài tay", "Jeans baggy", "Dây chuyền bạc"], "Tối mát, đêm nhạc, battle rap")],
                 ["Đi chơi tối", "Xem show hip-hop", "Dạo phố cuối tuần"]),
    "rock": _a("Rock Attitude", "Da, denim, band tee — cũ một chút càng chất",
               ["Áo band tee", "Áo khoác da/denim", "Quần jeans rách nhẹ hoặc đen", "Boots"],
               ["Saint Laurent", "Balmain", "Rick Owens"], ["Levi's", "Dr. Martens", "AllSaints", "Converse"],
               ["Routine", "Yame", "Dirty Coins"],
               [("Gig night", ["Band tee", "Áo khoác da", "Jeans đen", "Dr. Martens"], "Đi xem band, quán bar"),
                ("Denim day", ["Áo sơ mi flannel", "Jeans xanh đậm", "Converse", "Vòng tay da"], "Cuối tuần, đi phượt")],
               ["Xem live/band", "Đi phượt", "Tụ tập bạn bè buổi tối"]),
    "metal": _a("Dark Metal", "Đen toàn tập, kim loại và boots nặng",
                ["Áo đen in hoạ tiết", "Áo khoác da", "Quần đen rách/skinny", "Boots đế dày"],
                ["Rick Owens", "Alexander McQueen", "Ann Demeulemeester"], ["Dr. Martens", "Dickies", "Vans", "AllSaints"],
                ["Dirty Coins", "Bad Habits"],
                [("All black", ["Áo thun đen graphic", "Quần đen", "Boots", "Dây xích/vòng bạc"], "Concert metal, đi chơi đêm"),
                 ("Biker", ["Áo khoác da", "Áo đen trơn", "Jeans đen", "Găng tay"], "Đi phượt, trời lạnh")],
                ["Xem live metal", "Đi chơi đêm", "Ngày u ám"]),
    "edm": _a("Festival / Rave", "Neon, phản quang, thoải mái để nhảy",
              ["Áo/quần sáng màu hoặc metallic", "Phụ kiện phát sáng", "Giày êm", "Túi đeo chéo gọn"],
              ["Mugler", "Balenciaga", "Y-3"], ["Nike", "Adidas", "Puma", "Zara"], ["Degrey", "Teelab", "Ssstutter"],
              [("Festival day", ["Áo tank metallic", "Quần short/cargo nhẹ", "Sneaker êm", "Kính mát"], "Lễ hội âm nhạc ban ngày"),
               ("Rave night", ["Crop top phản quang", "Quần ống rộng", "Giày đế dày", "Vòng LED"], "Club, đêm nhạc EDM")],
              ["Festival", "Club/party", "Chạy bộ buổi tối"]),
    "rnb": _a("Smooth & Sensual", "Tối giản, chất liệu mềm, đường cắt tinh tế",
              ["Áo satin/lụa", "Quần/váy ôm vừa phải", "Áo khoác dáng dài", "Trang sức mảnh"],
              ["Saint Laurent", "The Row", "Tom Ford", "Bottega Veneta"], ["COS", "Massimo Dutti", "Mango", "Uniqlo U"],
              ["Ivy moda", "Elise", "Owen", "Routine"],
              [("Date night", ["Áo satin", "Quần tây ống đứng", "Giày loafer/boots", "Dây chuyền mảnh"], "Hẹn hò tối"),
               ("Soft layers", ["Áo len mỏng", "Áo khoác dài", "Quần đen", "Mắt kính"], "Cafe chiều, nghe nhạc ở nhà hàng")],
              ["Hẹn hò", "Bữa tối ngoài", "Đêm nhạc acoustic/lounge"]),
    "jazz": _a("Vintage Tailored", "Vest, sơ mi, màu đất — lịch lãm kiểu cũ",
               ["Blazer cổ điển", "Sơ mi/áo len cổ polo", "Quần tây", "Mũ fedora/beret"],
               ["Ralph Lauren", "Tom Ford", "Burberry"], ["Massimo Dutti", "Uniqlo", "Hugo Boss", "Brooks Brothers"],
               ["Owen", "The Blues", "Routine"],
               [("Jazz club", ["Blazer nâu/xám", "Sơ mi", "Quần tây", "Giày da"], "Đêm nhạc jazz, bữa tối sang"),
                ("Cafe chiều", ["Áo len polo", "Quần chinos", "Loafer", "Mũ beret"], "Cafe, triển lãm")],
               ["Đêm jazz", "Triển lãm/bảo tàng", "Bữa tối nhẹ nhàng"]),
    "classical": _a("Elegant Classic", "Thanh lịch, ít chi tiết, chất liệu tốt",
                    ["Áo sơ mi/đầm dáng suông", "Blazer cắt may chuẩn", "Màu trung tính", "Giày da/cao gót thanh"],
                    ["Chanel", "Dior", "Giorgio Armani", "Max Mara"], ["COS", "Massimo Dutti", "Theory"],
                    ["Elise", "Owen", "Ivy moda"],
                    [("Concert hall", ["Đầm/vest tối màu", "Giày da", "Trang sức tối giản"], "Nhà hát, buổi hoà nhạc"),
                     ("Day elegant", ["Sơ mi trắng", "Quần tây", "Loafer"], "Họp, gặp đối tác, triển lãm")],
                    ["Nhà hát/hoà nhạc", "Sự kiện trang trọng", "Công sở"]),
    "latin": _a("Latin Heat", "Màu nóng, hoạ tiết, váy/áo bay theo nhịp nhảy",
                ["Váy xòe/áo hoạ tiết", "Màu đỏ, cam, vàng", "Giày dễ nhảy", "Khuyên tròn lớn"],
                ["Dolce & Gabbana", "Versace", "Carolina Herrera"], ["Zara", "Mango", "Desigual", "Havaianas"],
                ["Ivy moda", "Canifa", "Yame"],
                [("Summer salsa", ["Váy xòe hoạ tiết", "Sandal", "Khuyên tròn"], "Tiệc ngoài trời, đi biển"),
                 ("Reggaeton night", ["Crop top", "Quần jeans cạp cao", "Sneaker", "Túi mini"], "Club, quán bar")],
                ["Tiệc ngoài trời", "Đi biển", "Nhảy cuối tuần"]),
    "reggae": _a("Boho Roots", "Vải tự nhiên, màu đất, thoải mái",
                 ["Áo linen/cotton", "Quần rộng", "Sandal", "Vòng tay đan, mũ len/rộng vành"],
                 ["Marni", "Etro"], ["Patagonia", "Birkenstock", "Uniqlo", "Rip Curl"], ["Canifa", "Coolmate", "Yame"],
                 [("Beach day", ["Áo linen mở cúc", "Quần short", "Sandal"], "Biển, picnic"),
                  ("Sunset chill", ["Áo thun cotton", "Quần rộng", "Mũ rộng vành"], "Chiều cuối tuần")],
                 ["Đi biển", "Picnic", "Chiều cuối tuần"]),
    "alt": _a("Indie Layers", "Đồ thrift, layering, tông trầm",
              ["Áo len cũ/áo khoác dày", "Quần ống suông/corduroy", "Giày vải/boots", "Túi tote"],
              ["Acne Studios", "Maison Margiela", "Our Legacy"], ["Carhartt WIP", "Dr. Martens", "Uniqlo", "Levi's", "Vans"],
              ["Ssstutter", "Routine", "Degrey"],
              [("Rainy indie", ["Áo len", "Áo khoác dài", "Quần corduroy", "Boots"], "Chiều mưa, quán cafe"),
               ("Gig casual", ["Áo thun graphic", "Áo sơ mi mặc ngoài", "Jeans", "Vans"], "Show nhỏ, live house")],
              ["Quán cafe/sách", "Show nhỏ", "Trời mưa, se lạnh"]),
    "lofi": _a("Cozy Lo-fi", "Hoodie, len, tông ấm — như cái chăn",
               ["Hoodie/sweater", "Quần jogger/rộng", "Tất dày", "Kính tròn/beanie"],
               ["Lemaire", "Jil Sander"], ["Uniqlo", "Muji", "Champion", "New Balance"], ["Coolmate", "Routine", "Canifa"],
               [("Home study", ["Sweater", "Quần jogger", "Tất dày"], "Học, làm việc ở nhà"),
                ("Rainy walk", ["Hoodie", "Áo khoác chống nước nhẹ", "Giày êm"], "Đi bộ trời mưa")],
               ["Học/làm việc ở nhà", "Đêm khuya", "Ngày mưa"]),
    "kpop": _a("K-Style Layered", "Layer đa tầng, màu bắt mắt, phụ kiện nhỏ",
               ["Áo khoác crop/oversized", "Quần ống rộng hoặc váy xếp ly", "Sneaker dày", "Phụ kiện: kẹp, vòng cổ, mũ bucket"],
               ["Dior", "Chanel", "Louis Vuitton", "Celine"], ["Zara", "COS", "Adidas", "New Balance", "Mango"],
               ["Ivy moda", "Teelab", "Ssstutter", "Degrey"],
               [("Airport look", ["Áo hoodie crop", "Quần jogger", "Sneaker", "Túi đeo chéo"], "Đi chơi, đi học"),
                ("Stage-inspired", ["Áo khoác cắt xẻ", "Quần ống rộng", "Giày đế dày", "Phụ kiện kim loại"], "Fan meeting, concert")],
               ["Concert, fan meeting", "Đi chơi cùng bạn", "Chụp ảnh sống ảo"]),
    "vpop": _a("Việt Nhẹ Nhàng", "Thanh lịch, tối giản, thêm chút nét Việt",
               ["Áo dài cách tân/áo kiểu cổ tàu", "Váy/quần ống suông", "Màu pastel hoặc trung tính", "Trang sức mảnh"],
               ["Max Mara", "Valentino", "Chanel"], ["Uniqlo", "Zara", "COS", "Mango"],
               ["Ivy moda", "Elise", "Owen", "The Blues", "Canifa"],
               [("Chiều Sài Gòn", ["Sơ mi linen", "Quần ống suông", "Giày bệt"], "Cafe, dạo phố"),
                ("Áo dài cách tân", ["Áo dài ngắn tay/cách tân", "Quần suông", "Sandal"], "Tết, lễ, chụp ảnh")],
               ["Tết/lễ", "Cafe chiều", "Hẹn hò nhẹ nhàng"]),
    "acoustic": _a("Natural Folk", "Linen, denim, tông đất — thật và gần gũi",
                   ["Áo sơ mi linen/flannel", "Jeans", "Giày da/boots mộc", "Mũ rộng vành"],
                   ["Ralph Lauren", "Isabel Marant"], ["Levi's", "Uniqlo", "Patagonia", "Birkenstock"],
                   ["Canifa", "Coolmate", "Yame"],
                   [("Weekend easy", ["Sơ mi linen", "Jeans", "Giày da mộc"], "Cuối tuần, đi chơi gần"),
                    ("Camp & music", ["Flannel", "Quần cargo nhẹ", "Boots"], "Cắm trại, đêm nhạc ngoài trời")],
                   ["Cắm trại", "Đêm nhạc ngoài trời", "Buổi sáng chậm"]),
    "ambient": _a("Quiet Minimal", "Trung tính, oversized mềm, ít logo",
                  ["Áo/quần tông xám-be-đen", "Phom rộng nhẹ", "Giày trắng/đen trơn", "Túi tote tối giản"],
                  ["Jil Sander", "The Row", "Lemaire"], ["COS", "Muji", "Uniqlo U", "Arket"],
                  ["Coolmate", "Routine", "Ssstutter"],
                  [("All neutral", ["Áo len mỏng be", "Quần suông xám", "Giày trắng"], "Đi làm, gallery"),
                   ("Night calm", ["Áo dài tay đen", "Quần đen", "Áo khoác nhẹ"], "Đêm yên tĩnh")],
                  ["Làm việc tập trung", "Gallery/triển lãm", "Đêm khuya"]),
}


def _ar(arch, headline, style, sig, ties=None):
    return {"arch": arch, "headline": headline, "style": style, "sig": sig, "ties": ties or []}


# Ho so rieng cho mot so nghe si. Mo ta dua tren hinh anh cong chung; chi liet ke hop tac
# trong muc 'ties' khi la thong tin cong khai, ro rang. Phong cach co the doi theo tung thoi ky.
ARTISTS = {
    "sontungmtp": _ar("pop", "Thời thượng, mỗi sản phẩm một hình ảnh",
                      "Hình ảnh đổi liên tục theo từng MV: khi lịch lãm với vest, khi đậm chất streetwear, khi cách tân chất liệu và hoạ tiết Việt. Thường nổi bật với màu tóc, phối layer táo bạo và phụ kiện kim loại.",
                      ["Vest/áo khoác cắt may", "Màu tóc nổi bật", "Layer táo bạo", "Phụ kiện kim loại"]),
    "taylorswift": _ar("pop", "Mỗi 'era' một phong cách",
                       "Phong cách đổi theo từng thời kỳ album: váy vintage và son đỏ, bodysuit lấp lánh trên sân khấu, cardigan len đậm chất cottagecore, hay tông tối sắc lạnh.",
                       ["Son đỏ + eyeliner cổ điển", "Bodysuit lấp lánh", "Cardigan len, váy hoa", "Boots cao cổ"]),
    "billieeilish": _ar("hiphop", "Oversized, không theo khuôn mẫu",
                        "Nổi tiếng với đồ rộng thùng thình, tông đen pha neon, layer nhiều lớp để người nghe chú ý tới âm nhạc hơn dáng người. Về sau thử thêm chất cổ điển và corset.",
                        ["Áo oversized", "Quần baggy", "Đen + neon xanh lá", "Phụ kiện bản to"],
                        ["Nike (có sản phẩm hợp tác)", "Gucci, Burberry (từng xuất hiện trong dịp lớn)"]),
    "bts": _ar("kpop", "Chỉn chu trên sân khấu, mỗi người một gu",
               "Sân khấu đồng bộ, tinh tế; ngoài đời mỗi thành viên có gu riêng: streetwear, tailoring tối giản, vintage. Nhiều thành viên từng làm gương mặt đại diện cho các nhà mốt cao cấp.",
               ["Suit cắt may mềm", "Streetwear layer", "Phụ kiện thanh nhã"]),
    "blackpink": _ar("kpop", "Glam, sang và cá tính",
                     "Hay kết hợp đồ cao cấp với streetwear: áo khoác da, váy mini, boots, phụ kiện nổi. Cùng một nhóm nhưng mỗi thành viên có nét riêng — nữ tính, cá tính hay tối giản.",
                     ["Áo khoác da", "Váy mini", "Boots cao", "Phụ kiện lớn"]),
    "harrystyles": _ar("rock", "Phá ranh giới giới tính",
                       "Nổi bật với quần ống loe, vest hoạ tiết, ngọc trai, cardigan nhiều màu, khăn lông vũ và boots; thể hiện sự tự do không phân biệt nam nữ trong thời trang.",
                       ["Quần ống loe", "Vest hoạ tiết", "Ngọc trai", "Khăn lông vũ"], ["Gucci (gắn bó nhiều năm)"]),
    "badbunny": _ar("latin", "Táo bạo, luôn có điểm bất ngờ",
                    "Bất chấp khuôn mẫu: móng tay sơn, hoạ tiết lạ, phối đồ nam với chi tiết nữ tính, sneaker thể thao; mỗi lần xuất hiện đều có một điểm gây chú ý.",
                    ["Móng tay sơn", "Hoạ tiết lạ", "Sneaker thể thao", "Phụ kiện bản lớn"], ["Adidas (hợp tác dòng giày)"]),
    "rihanna": _ar("rnb", "Biểu tượng — từ couture đến streetwear",
                   "Chuyển mượt từ đồ cao cấp, couture sang streetwear; tạo xu hướng với layer cắt xẻ, phom rộng, phụ kiện lớn. Cô cũng sáng lập các thương hiệu thời trang/làm đẹp riêng.",
                   ["Phom rộng", "Layer cắt xẻ", "Phụ kiện lớn", "Màu nổi"], ["Fenty (thương hiệu của cô)"]),
    "dualipa": _ar("pop", "Retro-disco hiện đại",
                   "Ưa bodycon, chất liệu ánh kim và sequin, quần ống loe kiểu 70s, boots cao; kết hợp nét disco cổ điển với đường cắt hiện đại.",
                   ["Váy ôm", "Sequin/ánh kim", "Ống loe 70s", "Boots cao"]),
    "edsheeran": _ar("acoustic", "Giản dị, thoải mái",
                     "Gần như luôn là áo thun hoặc hoodie, jeans và sneaker: giản dị, đời thường, đúng chất người hát một mình với cây guitar.",
                     ["Áo thun/hoodie", "Jeans", "Sneaker"]),
    "theweeknd": _ar("rnb", "Điện ảnh, mỗi giai đoạn một nhân vật",
                     "Gắn với những hình ảnh mang tính kể chuyện: vest đỏ, áo khoác dài, tông tối, đôi khi cả nhân vật hoá trang; phong cách như các cảnh phim.",
                     ["Blazer đỏ", "Áo khoác dài", "Tông tối", "Kính đen"]),
    "travisscott": _ar("hiphop", "Streetwear đúng chất Mỹ",
                       "Quần áo rộng, hoạ tiết in lớn, sneaker hợp tác và phụ kiện nổi bật; hình ảnh gắn chặt với văn hoá sneaker.",
                       ["Hoodie in lớn", "Quần cargo", "Sneaker hợp tác", "Dây chuyền"], ["Nike/Jordan (hợp tác giày)", "Cactus Jack (thương hiệu của anh)"]),
    "kendricklamar": _ar("hiphop", "Tối giản, thực dụng",
                         "Thường chọn áo thun trơn, đồ workwear và sneaker; ít phô trương, để lời nhạc nói thay.",
                         ["Áo thun trơn", "Workwear", "Sneaker"], ["Nike (hợp tác dòng Cortez)"]),
    "brunomars": _ar("rnb", "Retro 70s, funk và bóng bẩy",
                     "Vest bóng, áo sơ mi hoạ tiết, dây chuyền vàng, giày bóng — ánh sáng của sân khấu funk/soul.",
                     ["Vest bóng", "Dây chuyền vàng", "Giày bóng"]),
    "adele": _ar("classical", "Thanh lịch cổ điển",
                 "Ưa đầm dạ hội phom đẹp, màu tối hoặc trung tính, trang điểm eyeliner cổ điển; sang trọng và tập trung vào giọng hát.",
                 ["Đầm dạ hội", "Eyeliner cổ điển", "Màu trung tính"]),
    "coldplay": _ar("alt", "Rực rỡ và lạc quan",
                    "Áo khoác màu sáng, đồ giản dị pha sắc màu; vòng tay LED và confetti là một phần của sân khấu.",
                    ["Áo khoác màu sáng", "Quần jeans", "Phụ kiện LED"]),
    "denvau": _ar("acoustic", "Đời thường như người hàng xóm",
                  "Phong cách giản dị: áo thun, hoodie, quần túi hộp hoặc jeans — gần gũi, không cầu kỳ.",
                  ["Áo thun/hoodie", "Quần túi hộp", "Giày thể thao"]),
    "hoangthuylinh": _ar("vpop", "Dân gian đương đại",
                         "Thường kết hợp chất liệu và hoạ tiết văn hoá Việt (thổ cẩm, áo dài cách tân) với phom dáng thời trang hiện đại; hình ảnh sân khấu giàu tính điện ảnh.",
                         ["Thổ cẩm/hoạ tiết dân gian", "Áo dài cách tân", "Phụ kiện lớn"]),
    "mck": _ar("hiphop", "Streetwear Việt cá tính",
               "Đồ rộng, layering, phụ kiện bạc; phong cách rapper trẻ Việt.", ["Đồ oversized", "Dây chuyền bạc", "Sneaker"]),
    "hieuthuhai": _ar("hiphop", "Streetwear trẻ trung",
                      "Hay mặc hoodie, áo thun in hình, quần rộng, sneaker; năng động và thoải mái.", ["Hoodie", "Quần rộng", "Sneaker"]),
    "arianagrande": _ar("pop", "Ponytail cao, boots đùi",
                        "Gắn liền với tóc buộc cao, hoodie oversized phối váy ngắn và boots cao đùi; nữ tính, ngọt ngào.",
                        ["Ponytail cao", "Hoodie oversized", "Boots cao đùi"]),
    "justinbieber": _ar("hiphop", "Oversized và đời thường",
                        "Quần áo rộng, hoodie, quần jogger, mũ — thoải mái và dễ mặc.", ["Hoodie oversized", "Quần rộng", "Mũ lưỡi trai"],
                        ["Drew House (thương hiệu của anh)"]),
    "oliviarodrigo": _ar("alt", "Y2K pha grunge",
                         "Đầm babydoll, boots combat, kẹp bướm — nét ngọt nữ tính pha grunge thập niên 90-2000.",
                         ["Đầm babydoll", "Combat boots", "Kẹp bướm"]),
    "postmalone": _ar("rock", "Casual Mỹ, đậm chất đời",
                      "Áo thun band, flannel, quần jeans, xăm hình và phụ kiện lấm tấm; thoải mái và hơi phóng khoáng.",
                      ["Band tee", "Flannel", "Jeans", "Phụ kiện bạc"]),
    "newjeans": _ar("kpop", "Y2K và preppy dễ thương",
                    "Mix đồ thể thao, preppy và Y2K: áo polo, váy xếp ly, giày vải, phụ kiện nhỏ — trẻ trung và thoải mái.",
                    ["Áo polo", "Váy xếp ly", "Giày vải", "Phụ kiện nhỏ"]),
}


def primary_artist(name):
    return re.split(r"\s*[,&;]\s*|\s+(?:feat|ft)\b\.?\s*|\s+x\s+", name or "", flags=re.I)[0]


def fashion_for(bucket, artist):
    q = urllib.parse.quote
    prim = primary_artist(artist)
    art = ARTISTS.get(norm(prim))
    a = ARCH[art["arch"] if art else bucket]
    out = {"known": bool(art), "artist": artist, "archetype": a["name"], "brands": a["brands"],
           "outfits": a["outfits"], "occasions": a["when"],
           "links": {"images": "https://www.google.com/search?tbm=isch&q=" + q(f"{prim} outfit style"),
                     "pinterest": "https://www.pinterest.com/search/pins/?q=" + q(f"{prim} outfit"),
                     "brand_q": "https://www.google.com/search?q="}}
    if art:
        out.update(headline=art["headline"], style=art["style"], signature=art["sig"], ties=art["ties"])
    else:
        out.update(headline=a["headline"], signature=a["signature"], ties=[],
                   style="SoundWave chưa có hồ sơ riêng cho nghệ sĩ này nên gợi ý theo phong cách phổ biến của thể loại. "
                         "Mở ảnh outfit thật của nghệ sĩ ở các nút bên dưới để so sánh.")
    return out


# --------------------------------------------------------------- PHIM THEO TAM TRANG
def _f(title, why):
    return {"title": title, "why": why}


MOODS = {
    "vui": {"label": "Vui vẻ", "emoji": "😄", "desc": "Muốn cười, muốn giữ năng lượng tích cực.",
            "genres": ["Hài", "Ca nhạc", "Gia đình", "Hoạt hình"],
            "films": [_f("Mamma Mia!", "Nhạc ABBA, biển xanh, vui từ đầu đến cuối"),
                      _f("Paddington 2", "Ấm áp, hài hước và rất dễ thương"),
                      _f("Crazy Rich Asians", "Hài lãng mạn, màu sắc rực rỡ"),
                      _f("School of Rock", "Rock, trẻ con và nhiều tiếng cười"),
                      _f("Bố Già", "Hài - chính kịch Việt về gia đình, vừa cười vừa lắng")],
            "when": ["Cuối tuần cùng bạn bè hoặc gia đình", "Sau một tuần mệt"]},
    "buon": {"label": "Buồn", "emoji": "🥀", "desc": "Cần một nơi để cảm xúc được thả ra.",
             "genres": ["Chính kịch", "Lãng mạn buồn", "Phim độc lập"],
             "films": [_f("Eternal Sunshine of the Spotless Mind", "Về ký ức, mất mát và tình yêu"),
                       _f("Your Name", "Hoạt hình đẹp, buồn nhẹ và đẹp"),
                       _f("Her", "Cô đơn và kết nối trong thời công nghệ"),
                       _f("Mắt Biếc", "Mối tình đơn phương trong ký ức Việt"),
                       _f("Hachi: A Dog's Tale", "Cẩn thận, dễ khóc — nhưng rất đáng xem")],
             "when": ["Đêm mưa ở nhà", "Khi muốn khóc một trận cho nhẹ lòng"]},
    "chill": {"label": "Thư giãn", "emoji": "🍃", "desc": "Muốn nhẹ nhàng, không căng não.",
              "genres": ["Slice of life", "Hoạt hình nhẹ", "Phim đồng quê"],
              "films": [_f("Lost in Translation", "Nhịp chậm, Tokyo về đêm, rất chill"),
                        _f("Amélie", "Dễ thương, màu sắc và những chuyện nhỏ"),
                        _f("Kiki's Delivery Service", "Ghibli ấm áp, thoải mái"),
                        _f("Little Forest", "Nấu ăn, cuộc sống chậm miền quê"),
                        _f("Tôi Thấy Hoa Vàng Trên Cỏ Xanh", "Tuổi thơ làng quê Việt, nhẹ nhàng")],
              "when": ["Chủ nhật nằm nhà", "Trước khi ngủ"]},
    "nangluong": {"label": "Tràn năng lượng", "emoji": "⚡", "desc": "Cần nhịp nhanh, cao trào và adrenaline.",
                  "genres": ["Hành động", "Âm nhạc nhịp nhanh", "Đua xe"],
                  "films": [_f("Baby Driver", "Hành động ăn nhịp theo playlist"),
                            _f("Whiplash", "Trống, áp lực và nhịp độ nghẹt thở"),
                            _f("Mad Max: Fury Road", "Gần như một cú rượt đuổi dài"),
                            _f("Top Gun: Maverick", "Bay, tốc độ và cảm xúc"),
                            _f("Hai Phượng", "Hành động Việt nhanh và gọn")],
                  "when": ["Sau khi tập thể thao", "Tối thứ Sáu"]},
    "langman": {"label": "Lãng mạn", "emoji": "💞", "desc": "Muốn yêu, muốn nhớ, muốn mơ mộng.",
                "genres": ["Tình cảm", "Hài lãng mạn", "Phim tình yêu cổ điển"],
                "films": [_f("Before Sunrise", "Hai người, một đêm và những cuộc trò chuyện"),
                          _f("La La Land", "Âm nhạc, ước mơ và tình yêu"),
                          _f("About Time", "Ấm và lãng mạn, rất dễ xem"),
                          _f("Pride & Prejudice", "Lãng mạn cổ điển"),
                          _f("Cô Gái Đến Từ Hôm Qua", "Tình đầu thanh xuân Việt")],
                "when": ["Hẹn hò tối", "Ngày kỷ niệm"]},
    "hoainiem": {"label": "Hoài niệm", "emoji": "📼", "desc": "Nhớ về ngày cũ, người cũ, nơi cũ.",
                 "genres": ["Phim thanh xuân", "Phim lịch sử nhẹ", "Hoạt hình hoài cổ"],
                 "films": [_f("Cinema Paradiso", "Tình yêu dành cho điện ảnh và tuổi thơ"),
                           _f("Stand by Me", "Tình bạn tuổi thiếu niên"),
                           _f("Coco", "Ký ức, gia đình và âm nhạc"),
                           _f("Tháng Năm Rực Rỡ", "Tình bạn thanh xuân Việt"),
                           _f("Mùi Cỏ Cháy", "Tuổi thơ trong những năm chiến tranh")],
                 "when": ["Chiều hoàng hôn", "Gặp lại bạn cũ"]},
    "suytu": {"label": "Suy tư", "emoji": "🌌", "desc": "Muốn nghĩ sâu, nghĩ xa, hoặc tập trung.",
              "genres": ["Khoa học viễn tưởng", "Triết lý", "Chính kịch nội tâm"],
              "films": [_f("Interstellar", "Thời gian, gia đình và vũ trụ"),
                        _f("Arrival", "Ngôn ngữ và cách ta hiểu thời gian"),
                        _f("Soul", "Ý nghĩa sống, rất nhẹ nhàng"),
                        _f("Dead Poets Society", "Sống trọn vẹn và dám suy nghĩ"),
                        _f("Perfect Days", "Chậm rãi, đẹp trong cái bình thường")],
              "when": ["Đêm muộn khi yên tĩnh", "Khi cần tìm hướng đi"]},
    "noiloan": {"label": "Nổi loạn", "emoji": "🔥", "desc": "Muốn phá khuôn, xả bức bối, thấy mình lớn tiếng.",
                "genres": ["Nổi loạn", "Âm nhạc rock", "Tâm lý kịch tính"],
                "films": [_f("Sing Street", "Ban nhạc tuổi teen đầy bứt phá"),
                          _f("Scott Pilgrim vs. the World", "Hài - hành động - indie, phong cách rất riêng"),
                          _f("Bohemian Rhapsody", "Tiểu sử Queen, bùng nổ trên sân khấu"),
                          _f("Black Swan", "Căng thẳng và ám ảnh"),
                          _f("Fight Club", "Phản kháng, nhưng đừng xem lúc quá nặng đầu")],
                "when": ["Khi bực bội cần xả", "Đêm cuối tuần"]},
}

SLOTS = [(5, 10, "sang", "Buổi sáng", "Chọn phim ngắn hoặc nhẹ để không ngốn cả ngày."),
         (11, 13, "trua", "Buổi trưa", "Nên xem nhẹ, tránh phim quá nặng để còn năng lượng buổi chiều."),
         (14, 17, "chieu", "Buổi chiều", "Hợp phim 90–120 phút, hoặc vài tập phim ngắn."),
         (18, 22, "toi", "Buổi tối", "Thời gian tốt nhất cho phim dài, chọn đúng mood của bạn."),
         (23, 28, "khuya", "Đêm khuya", "Chọn phim nhẹ, ít chớp sáng và đừng xem quá muộn nếu mai bận.")]


def slot_for(hour):
    h = 0 if hour is None else int(hour) % 24
    for a, b, k, label, tip in SLOTS:
        if a <= h <= b or a <= h + 24 <= b:
            return {"key": k, "label": label, "tip": tip}
    return {"key": "toi", "label": "Buổi tối", "tip": SLOTS[3][4]}


GENRE_MOOD = {"pop": "vui", "hiphop": "nangluong", "rock": "noiloan", "edm": "nangluong", "rnb": "langman", "jazz": "chill",
              "classical": "suytu", "latin": "vui", "reggae": "chill", "metal": "noiloan", "alt": "suytu", "lofi": "chill",
              "kpop": "vui", "vpop": "langman", "acoustic": "hoainiem", "ambient": "suytu"}
AUDIUS_MOOD = {"peaceful": "chill", "easygoing": "chill", "cool": "chill", "romantic": "langman", "sensual": "langman",
               "tender": "langman", "sentimental": "hoainiem", "yearning": "buon", "melancholy": "buon", "brooding": "suytu",
               "serious": "suytu", "sophisticated": "suytu", "gritty": "noiloan", "defiant": "noiloan", "aggressive": "noiloan",
               "fiery": "noiloan", "rowdy": "nangluong", "excited": "nangluong", "energizing": "nangluong",
               "empowering": "nangluong", "stirring": "nangluong", "upbeat": "vui"}


def mood_for(bucket, audius_mood, hour):
    m = AUDIUS_MOOD.get((audius_mood or "").lower()) or GENRE_MOOD.get(bucket, "chill")
    if slot_for(hour)["key"] == "khuya" and m in ("vui", "nangluong"):
        m = "chill"
    return m


def moods_payload(hour):
    s = slot_for(hour)
    base = {"sang": "chill", "trua": "vui", "chieu": "chill", "toi": "langman", "khuya": "suytu"}[s["key"]]
    return {"moods": MOODS, "slot": s, "default": base}


def build(genre, audius_mood, title, artist, hour):
    b = bucket_for(genre, title, artist)
    return {"genre": b, "genre_label": LABELS[b], "source_genre": genre or "", "audius_mood": audius_mood or "",
            "vibe": VIBES[b], "fashion": fashion_for(b, artist), "mood": mood_for(b, audius_mood, hour), "slot": slot_for(hour)}
