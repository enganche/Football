# Chín Mươi

Game bóng đá 3D chạy trên trình duyệt, dựng bằng Vite và Three.js.

## Chạy

Cần Node.js 20.19 trở lên.

```
npm install
npm run dev
```

Mở http://localhost:5173.

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Chạy để chơi và sửa code, trang tự tải lại khi đổi file |
| `npm run lan` | Như trên, thêm địa chỉ để máy khác trong cùng mạng vào chơi |
| `npm run build` | Đóng gói vào `dist/` |
| `npm run preview` | Chạy bản đã đóng gói ở http://localhost:4173 |
| `npm test` | Kiểm tra nhanh trận đấu, chiến thuật, trợ giúp và máy chủ (khoảng nửa phút). `npm test -- <từ>` chỉ chạy mục có từ đó, `npm test -- 1/4` chạy một phần tư |
| `npm run sim -- new 6 2` | Cho máy đá 6 trận ở mức 2 rồi in số liệu |

Phòng chơi online, thử thách ngày và đội hình chia sẻ cần máy chủ Vite đang chạy (`dev`, `lan` hoặc `preview`). Nếu chỉ chép `dist/` lên một trang tĩnh thì các phần còn lại vẫn chơi được. Vercel cũng chạy theo cách này, nên bản trên Vercel không có phòng online và bảng chung. Tiến trình chơi lưu trong trình duyệt, bảng chung lưu ở `.data/boards.json`.

Máy chủ này không có đăng nhập, chỉ nên dùng trong mạng nhà, không mở ra Internet.

## Code nằm ở đâu

| File | Nội dung |
| --- | --- |
| `src/match.js` | Luật, bóng, kỹ thuật cá nhân, quyết định của người có bóng |
| `src/brain.js` | Di chuyển của 22 cầu thủ: kèm người, áp sát, chạy chỗ |
| `src/tactics.js` | Sáu lối chơi, chuyển trạng thái, hàng thủ, thời điểm áp sát, huấn luyện viên máy |
| `src/roles.js` | Vai trò và sở thích của từng cầu thủ theo vị trí, chỉ số, chân thuận |
| `src/assist.js` | Trợ giúp ngầm cho người chơi và cân bằng trận đấu |
| `src/duel.js` | Tranh chấp tay đôi: tì vai, gỡ bóng, loạng choạng, và lúc nào thì không được đổi người |
| `src/craft.js` | Thể lực hai tầng, động tác rê bóng, sút giả, luật lợi thế |
| `src/moves.js` | Hình của các động tác tự vẽ: năm kỹ thuật, ngoặt bóng, sút xoáy, bấm bóng, đỡ ngực, đỡ đùi, đỡ gầm giày |
| `src/orders.js`, `src/shout.js` | Lệnh nhanh cho cả đội khi bóng đang lăn: luật ở file đầu, bảng nút, tay cầm và phím ở file sau |
| `src/drills.js`, `src/drillboard.js` | Sáu bài tập kỹ năng: luật và chấm sao ở file đầu (chạy được không cần màn hình), bảng điểm và kỷ lục ở file sau |
| `src/physics.js` | Quỹ đạo và va chạm của bóng |
| `src/view.js` và các file dựng hình | Three.js |
| `src/gfx.js`, `src/cine.js` | Năm mức đồ họa và từng công tắc ở file đầu; các lớp hậu kỳ của mức Điện ảnh (bóng tiếp xúc, xóa phông, tông màu, tăng nét) ở file sau |
| `src/cloth.js`, `src/turf.js`, `src/stand.js` | Chất liệu da và vải, mặt cỏ, khán giả của mức Điện ảnh |
| `src/physique.js`, `src/player-model.js` | Thân người, áo và quần nặn lại từ lưới gốc ở file đầu (`TRUNK`, `LEGS` là số đo theo độ cao); sáu dáng người (`BUILD`), khuôn mặt, tóc và vẽ áo ở file sau |
| `src/pose.js` | Trận đấu nói cho hình cầu thủ biết đang đứng, chạy hay làm gì |
| `src/footing.js` | Giữ chân trên cỏ: bước chậm thì đặt từng chân, chạy thì chân chạm cỏ đứng yên tại chỗ |
| `src/audio.js` | Âm thanh. Tiếng bóng và còi tạo bằng code, tiếng khán giả là bản thu thật. Hai nhóm có âm lượng riêng |
| `public/assets/sound/` | 11 đoạn khán giả, khoảng 600 KB, tải ngầm sau khi trận đã mở. Cắt bằng `tools/crowd.mjs` |
| `src/talk.js` | Hai bình luận viên mỗi thứ tiếng: ai nói câu nào, lúc nào người kia đáp lại, lời chào đầu trận, và khán đài nhỏ lại bao nhiêu khi có tiếng nói |
| `public/assets/sound/talk/` | 56 câu của bốn bình luận viên, khoảng 0,8 MB mỗi thứ tiếng, chỉ tải thứ tiếng đang chọn |
| `src/teams.js`, `src/clubs.js` | 266 đội: mỗi dòng trong `clubs.js` là một đội (tên, thành phố, sân, sức mạnh, áo, biểu tượng) |
| `src/heraldry.js`, `src/flags.js`, `src/laurels.js` | Vẽ logo, áo đấu, cờ và áp phích giải từ các dòng đó |
| `src/comps.js`, `src/season.js` | 21 giải đấu và cách chạy một mùa |
| `src/packs.js`, `src/tv.css` | Bộ đồ họa truyền hình của từng giải: bảng tỉ số, thẻ tiêu đề, bảng đội hình, kiểu chuyển cảnh, cổng ra sân, kiểu nhạc |
| `src/intro.js`, `src/music.js` | Cảnh đầu trận và nhạc của nó. Nhạc giải và bài hát của các đội tuyển đều do code soạn, không phải quốc ca thật |
| `src/grounds.js`, `src/stadium.js` | 17 sân có tên, 9 mẫu sân đổi màu theo đội nhà, và phần dựng hình. Đường chạy điền kinh dài 400 m (`RUN`), mặt cỏ dừng ở mép trong của nó. Mười kiểu cắt cỏ (`MOWS`) và bốn màu cỏ (`TONES`), chọn được ở màn Sân |
| `src/shapes.js`, `src/arenas.js` | Đường bao của khán đài (bầu dục nhiều cung, đa giác, thẳng); mái treo, lưng khán đài, lối ra, nhà và phố quanh các sân có đường chạy |
| `src/marks.js`, `src/names.js` | Vòng dưới chân cầu thủ, đích chuyền, đường bóng khi đá phạt và phát bóng; tên trên đầu cầu thủ đang giữ bóng |
| `src/touchline.js`, `src/wear.js` | Hai trọng tài biên và cờ; chọn áo cho hai đội và một trong tám màu áo trọng tài khác hẳn hai đội |
| `src/thumbs.js` | Hình vẽ của các nút cảm ứng |
| `src/flow.js`, `src/finger.js`, `src/trace.js` | Kiểu Chạm và vuốt: đọc ngón tay, hiểu một cú chạm hay vuốt nghĩa là gì (chạy được không cần màn hình), vòng và nét vẽ trên cỏ |
| `src/practice.js`, `src/props.js`, `src/gear.js` | Tập tự do: bóng mới, đá phạt, phạt góc, phạt đền; dụng cụ tập đặt ở đâu và cản bóng ra sao; hình của dụng cụ |
| `src/coach.js`, `src/gestures.js`, `public/assets/touch/` | Bài học đầu tiên sáu bước, bàn tay chỉ dẫn, và sáu ảnh thao tác chụp từ chính trận đấu |
| `src/load.js`, `src/shaders.js` | Màn hình tải, chia việc dựng sân thành từng phần nhỏ, giữ lại shader giữa các trận |
| `src/ui.js`, `src/screens.js`, `src/main.js` | Giao diện và luồng game |
| `src/platform.js`, `server/game-server.js` | Phòng online và bảng chung |
| `src/install.js` | Nhận ra iPhone, iPad và hướng dẫn đưa game ra màn hình chính |
| `public/icons/` | Logo và icon, tự vẽ. Bản vẽ gốc ở `tools/icons.mjs`: chạy `node tools/icons.mjs` để ghi lại các file SVG, rồi xuất lại PNG và `favicon.ico` từ đó |
| `tools/` | Mô phỏng và đo. `tools/legacy/` là engine của bản gốc, giữ lại để so sánh |

## Phím

Mặc định là kiểu FC Online, cùng một phím đổi nghĩa khi mất bóng. Đổi sang kiểu FIFA PC hoặc WASD ở mục Điều khiển.

| Phím | Có bóng | Mất bóng |
| --- | --- | --- |
| Mũi tên | Di chuyển | Di chuyển |
| S | Chuyền ngắn | Đổi cầu thủ |
| A | Tạt, chuyền dài | Xoạc bóng |
| W | Chọc khe | Gọi thủ môn lao ra |
| D | Sút, giữ để tăng lực | Giữ để áp sát |
| E | Chạy nhanh | Chạy nhanh |
| C | Che bóng | Thủ thế, chắn đường |
| Q | Gọi đồng đội chạy chỗ | Giữ để gọi đồng đội ép |
| Space | Kỹ thuật nhanh | Tranh bóng |
| Shift + mũi tên | Kỹ thuật theo hướng | |

Kết hợp: ZD cứa lòng, DD sút sệt căng, QD lốp bóng, QW chọc khe bổng, QS một hai, ZS chuyền căng, QA tạt sớm, AA tạt sệt, giữ D rồi chạm S là sút giả, E hai lần là đẩy bóng dài.

Lệnh nhanh: phím 1, 2, 3 đổi thế trận, 4 đến 9 là Chạy chỗ, Chồng biên, Tràn vòng cấm, Áp sát, Dâng cao, Lùi sâu. Tay cầm: D-pad lên rồi trái, lên, phải cho hàng tấn công, D-pad xuống rồi trái, lên, phải cho hàng phòng thủ, D-pad trái hoặc phải đổi thế trận. Cảm ứng: chạm nút Lệnh để mở bảng, vuốt lên hoặc xuống trên nút để đổi thế trận.

Bấm Shift năm lần liền có thể làm Windows hỏi bật Phím dính (Sticky Keys). Tắt lối tắt đó trong Windows, hoặc dùng Space thay cho Shift.

## Tên đội và giải

Tên thành phố và quốc gia là thật, còn câu lạc bộ, logo, áo đấu, cầu thủ và giải đấu là hư cấu. Cách đặt theo lối PES và Football Manager: thành phố cộng màu áo hoặc biệt danh (Hà Nội Tím, Manchester Red, Torino Zebra), giải mang tên chung (Giải Ngoại Hạng Việt, Cúp C1 Liên Châu). Khi thêm đội mới, đừng dùng tên, logo hay tên cầu thủ của câu lạc bộ thật. Dữ liệu nằm ở `src/teams.js`, `src/comps.js` và `src/grounds.js`.

Có 14 đội mỗi hạng ở Việt Nam, giải vô địch của 11 nước (Anh, Tây Ban Nha, Ý, Đức, Pháp, Brasil, Argentina, Mỹ, Ả Rập Xê Út, Nhật Bản, Hàn Quốc) và 44 đội tuyển. Thêm một đội: viết một dòng vào `src/clubs.js`, luôn ở cuối danh sách của giải đó. Thứ tự 36 đội đầu tiên không được đổi, vì bản lưu của người chơi ghi đội theo số thứ tự.

Sân nhà của đội viết là `mẫu@mã đội`, ví dụ `g28@bha`: mẫu sân `g28` mang tên, màu ghế, vỏ và cảnh quanh sân của đội `bha`.

## Vài cơ chế nên biết

- **Thể lực hai tầng.** Vạch mờ trên bảng tên là sức cả trận, vạch sáng là hơi cho pha chạy sắp tới. Hết hơi thì chạy chậm lại một chút chứ không mất nút tăng tốc.
- **Rê bóng** (phím Space, hoặc Shift kèm mũi tên) tùy hướng cần so với hướng chạy: cùng hướng là đảo chân, cùng hướng khi tăng tốc là xoay vòng, sang ngang là kéo bóng, ngược lại là vê bóng về, không gạt là động tác giả. Làm hai lần liền thì hậu vệ khó bị lừa hơn.
- **Sút giả:** đang giữ nút sút thì bấm chuyền, bóng đi theo hướng cần.
- **Lệnh nhanh** không sửa bảng chiến thuật: phần lớn tự hết sau 20 giây, Dâng cao và Lùi sâu giữ tới khi tắt, lệnh trái ngược tự hủy nhau. Áp sát làm cả đội tốn sức hơn. Không có khi chơi online.
- **Người của người chơi không tự xoạc:** máy chỉ tự đưa chân tranh bóng, muốn xoạc thì phải bấm nút Xoạc.
- **Lao vào người cầm bóng là tranh bóng:** giữ cần và nút chạy về phía anh ta thì cầu thủ tự chậm lại đúng lúc và đưa chân, không chạy quá đà. Giữ nút ép thì vào sớm hơn. Mức trợ giúp giảm dần theo độ khó, tắt trợ giúp thì không có.
- **Máy tự đổi cầu thủ khi phòng ngự:** mỗi đường chuyền của đối phương một lần. Cùng một người còn giữ bóng thì giữ nguyên, trừ khi người của bạn đã bị qua hoặc đứng quá xa và có đồng đội gần bóng hơn hẳn.
- **Chạm và vuốt:** chọn ở Điều khiển hoặc Cài đặt. Giữ và kéo để chạy, chạm đồng đội để chuyền, chạm khoảng trống để chọc khe, vuốt về khung thành để sút, chạm người có bóng của đối phương để áp sát. Hai ngón dùng cùng lúc được. Kiểu Nút bấm vẫn là mặc định.
- **Hướng sân:** Đội ta bên trái thì cả trận đội của bạn tấn công sang phải, mặc định trên điện thoại và máy tính bảng. Cố định thì hai đội đổi sân sau giờ nghỉ như thật. Chơi online, mỗi người có lựa chọn riêng; hai người chung một máy thì luôn đổi sân.
- **Sân tập:** không tỉ số, không khán giả, không việt vị, không ăn mừng. Ghi bàn xong cầu thủ quay lại và có bóng mới sau 1,5 giây. Người giả, thủ môn và hậu vệ đổi trong menu Tạm dừng.
- **Bài tập kỹ năng:** mỗi mức độ khó có thành tích riêng. Mốc sao là `stars` trong `DRILLS`.
- **Lợi thế:** bị phạm lỗi mà đội vẫn còn bóng thì trọng tài cho đá tiếp tối đa 2,6 giây. Mất bóng thì thổi lại, thẻ rút ở lần bóng chết kế tiếp.
- **Đánh biên và phạt góc:** cầu thủ cánh bám biên khi còn đường, tạt khi trong vòng cấm có người. Thủ môn chỉ ra bắt bóng bổng trong khoảng 6 đến 7 mét trước khung thành, xa hơn thì hai bên tranh chấp bằng đầu.
- **Cảnh đầu trận:** có ở mọi trận của giải và mọi trận giữa hai đội tuyển, bấm phím bất kỳ để vào thẳng trận. Hai đội tuyển gặp nhau thì có màn hát quốc ca, đội khách trước, chủ nhà sau. Trận chung kết có cúp đặt bên lối ra sân. Tắt hoặc rút ngắn ở Cài đặt, mục Cảnh đầu trận và Nhạc đầu trận.
- **Thêm một giải:** ngoài dòng trong `src/comps.js` cần một dòng trong `src/packs.js` và một khối `[data-comp=...]` trong `src/tv.css`. `npm test` báo nếu thiếu hoặc trùng giải khác.
- **Chọn áo:** đội khách đổi áo khi hai áo nhìn giống nhau từ xa (`pickKits` trong `src/view.js`).
- **Mất bóng:** một người áp sát, một người bọc lót, còn lại giữ khối. Khi người chơi đã tự theo bóng thì không đồng đội nào lao lên cùng. Tiền đạo cắm và cầu thủ cánh ở xa bóng đứng cao, giãn rộng để chờ phản công (`outlets` trong `src/tactics.js`).
- **Có bóng:** luôn có hai người mở góc phía trên, một người đi song song, một người lùi làm chỗ chuyền về, và người băng sau lưng hàng thủ. Một tiền vệ cùng hai trung vệ ở lại phía sau (`planAttack` và `runs` trong `src/brain.js`).
- **Vai trò cá nhân:** trên nền luật chung, mỗi cầu thủ của cả hai đội có một kiểu chơi riêng, suy ra từ vị trí, chỉ số nổi bật so với các chỉ số còn lại của chính cầu thủ đó, chân thuận và kỹ năng (`src/roles.js`). Có 27 kiểu, ví dụ cánh bám biên và cánh bó trong, sát thủ vòng cấm và số 9 ảo. Kiểu chơi đổi chỗ đứng, cách chạy chỗ, việc chọn rê, chuyền, tạt hay sút, cách áp sát và tranh bóng. Màn hình Chiến thuật ghi vai trò của từng người và ba đối thủ cần chú ý.
- **Vùng áp sát:** máy chỉ lao lên tranh khi bóng qua một vạch tùy lối chơi (`huntFrom` trong `src/tactics.js`), xa hơn thì giữ khối và che đường chuyền.
- **Sức nặng của cầu thủ:** người đổ về trước khi bứt tốc, ngả ra khi phanh, nghiêng vào khúc cua và chao đi khi va chạm (`weigh` và `knock` trong `src/view.js`). Chỉ là hình, không đổi luật hay tốc độ.
- **Sút xa:** trong khoảng 15 m sút dễ trúng, càng ra xa bóng càng tản và phần trợ giúp ngắm càng giảm, trừ cầu thủ có kỹ năng sút xa. Bóng bay lâu thì thủ môn đọc được, bước ngang nhảy bắt hoặc với tay cao hơn.
- **Chiếu lại cơ hội:** bóng trúng cột, sượt khung thành hoặc bị cản phá rồi ra ngoài thì xem lại khoảng 3 giây, cách nhau ít nhất 50 giây, bỏ qua bằng nút bất kỳ. Không có khi chơi online. Tắt được trong Cài đặt.
- **Máy yếu:** cầu thủ ngoài khung hình không được vẽ và chỉ cập nhật động tác một phần ba số khung (`cull` trong `src/view.js`). Ở chế độ Tự động, mức đồ họa mà máy phải hạ xuống được nhớ trong một tuần. Chọn lại Tự động để máy đoán lại từ đầu.
- **Hiệu ứng cao cấp:** chín mục trong Đồ họa (`NEW` trong `src/gfx.js`): chất liệu da và áo, cỏ nổi khối, đèn bốn góc sân, bóng tiếp xúc, khán đài có chiều sâu, tông màu, tăng nét, xóa phông, nhòe khi lia máy. Bốn mức Thấp đến Rất cao để tất cả ở 0 nên hình không đổi; mức Điện ảnh bật hết; bật từng mục trên mức đang dùng cũng được. Chip yếu thì phần này được ẩn (`room`). Trận bị giật mà hạ độ phân giải chưa đủ thì game tạm tắt từng nhóm, nhóm nặng nhất trước (`SHED`), và bật lại khi bạn đổi một mục bất kỳ.

## Nguồn tiếng khán giả

Sáu bản thu ở sân thật, tác giả ghi là phạm vi công cộng (Public Domain Mark) trên radio aporee, lưu ở Internet Archive. Không bắt buộc ghi công, nhưng nên ghi:

| Bản thu | Tác giả | Dùng cho |
| --- | --- | --- |
| [Lisboa](https://archive.org/details/aporee_22905_26605) | Carlos Felgueiras | tiếng nền, bàn thắng, vỗ tay |
| [Napoli](https://archive.org/details/aporee_67254_77805) | timmermans.noa | bàn thắng |
| [Leeds](https://archive.org/details/aporee_31056_35699) | Alessandro Altavilla | tiếc nuối, vỗ tay |
| [Istanbul](https://archive.org/details/aporee_22882_26577) | emreyucelen | tiếng nền lúc sôi động, huýt sáo |
| [Madrid](https://archive.org/details/aporee_70612_82348) | Sono Mayrit | tiếc nuối, hát theo trống |
| [München](https://archive.org/details/aporee_60840_69926) | Gerhard Wicho | hát theo trống, huýt sáo |

Hai đoạn hát được làm nhòe thành tiếng vọng xa để không nghe ra tên câu lạc bộ thật. Muốn đổi đoạn, sửa `CUT` trong `tools/crowd.mjs` rồi chạy `node tools/crowd.mjs <thư mục chứa bản gốc>` (cần ffmpeg, tải khoảng 165 MB lần đầu).

Giọng bình luận viên do máy tạo bằng [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) (giấy phép Apache 2.0), không phải giọng của người thật nào.

## Chỉnh độ khó và lối chơi

- Độ khó của máy: `LEVELS` trong `src/match.js`. Đồng đội của người chơi dùng `MATES`, không yếu đi khi chọn mức dễ.
- Lối chơi: `STYLES` trong `src/tactics.js`.
- Vai trò cầu thủ: `ROLES` trong `src/roles.js`. `w` là chỉ số tạo nên vai trò, `m` là sở thích từ -1 đến 1.
- Mức trợ giúp theo độ khó: `HELP` và `EVEN` trong `src/assist.js`. Người chơi tắt được cả hai trong Cài đặt.

- Sút: độ tản của cú sút theo khoảng cách ở `shoot` trong `src/match.js`, thủ môn đọc bóng xa ở `seen` trong `src/keeper.js`.
- Tranh chấp: `src/duel.js`. `sturdy` là độ vững của một cầu thủ, `h` trong `grapple` là khả năng gỡ được bóng mỗi giây khi tì vào người, `fighting` và `hunting` giữ người đang tranh bóng không bị đổi. Máy chờ bao lâu mới ra chân: `wait` trong `engage` ở `src/brain.js`.

`node tools/shots.mjs side=0 lv=0,1 kind=open` đặt sẵn tình huống rồi sút hàng trăm quả, in ra tỉ lệ vào theo khoảng cách. `kind=cross,corner` đo tạt và phạt góc, `side=1` đo lúc máy tấn công. Nên đo từng phần, đo tất cả mất vài phút.

`node tools/duels.mjs sec=45 lv=0,1` cho người giả lập đá trọn trận, luôn đè nút tranh bóng, rồi in tỉ lệ đoạt bóng, bị đổi người giữa chừng, va chạm và phạm lỗi. Thêm `src=<thư mục>` để đo một bản khác của `src`.

`node tools/defend.mjs sec=25 how=hold,run,tap` dựng hàng trăm pha một chọi một với cần và nút chạy giữ suốt: giữ nút ép, chỉ lao tới, hoặc bấm nút tranh bóng. In ra tỉ lệ đoạt bóng, chạy quá đà, và số lần máy tự đổi người khi đối phương vẫn giữ bóng. `play=match` đá trọn trận để xem thêm phạm lỗi và tỉ số. Khi nào máy được tự đổi người: `mayLeave` trong `src/assist.js`. Lao tới mà không bấm nút: `onto` trong `src/duel.js`.

`node tools/looks.mjs sec=45` mặc hình cho cả 22 người khi đá, rồi đếm giây dang tay chữ T và phần trăm thời gian chân chạm cỏ mà vẫn trượt; `goals=1` chỉ xem ăn mừng. `node tools/swaps.mjs sec=40` bấm nút đổi cầu thủ khi phòng ngự và xem người được giao có phải người ra bóng tốt nhất không. Cả hai nhận `src=<thư mục>` để đo bản khác.

Sau khi chỉnh, chạy `node tools/bench.mjs new 60` để so với bản gốc (khoảng 3 phút).
