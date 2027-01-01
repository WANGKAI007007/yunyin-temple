// UI strings in this module are plain text. A new contributor locale falls back to English.
const keys =
  'hall explore sit bow ink count face spin again about close beads one reset done minutes begin alone together share noRoom lost full seat leave breatheIn breatheOut rested remaining still pull join syncing return music'.split(
    ' '
  );
const rows = {
  'zh-Hans':
    '静心堂|漫游|静坐|礼佛|抄经|念珠|不空成就佛|左右拖动观像，双击回正|回正|明代不空成就佛，约 1403–1424 年。三维扫描来自明尼阿波利斯艺术馆，表面金色为数字重绘。拖动可从不同角度端详，双击回正。点击礼佛进入大殿，或在这里静坐、抄经、拨念珠。|关闭|拨念珠|一百零八颗|重新计数|一圈圆满|分钟|开始静坐|独坐|同坐|匿名入座，只共享席位。|独坐模式 · 跟随光圈，自然呼吸。|席位连接已断开，继续独坐。|席位已满，可先独坐。|蒲团|结束静坐|吸气|呼气|静坐结束|余时|静坐|轻点或下拨念珠，随心默念。|同坐中|正在入座|返回静心堂|随息而坐，无需勉强。',
  'zh-Hant':
    '靜心堂|漫遊|靜坐|禮佛|抄經|念珠|不空成就佛|左右拖動觀像，按兩下回正|回正|明代不空成就佛，約 1403–1424 年。三維掃描來自明尼阿波利斯藝術館，表面金色為數位重繪。拖動可從不同角度端詳，按兩下回正。選擇禮佛進入大殿，或在這裡靜坐、抄經、撥念珠。|關閉|撥念珠|一百零八顆|重新計數|一圈圓滿|分鐘|開始靜坐|獨坐|同坐|匿名入座，只分享席位。|獨坐模式 · 跟隨光圈，自然呼吸。|席位連線已中斷，繼續獨坐。|席位已滿，可先獨坐。|蒲團|結束靜坐|吸氣|呼氣|靜坐結束|餘時|靜坐|輕點或下撥念珠，隨心默念。|同坐中|正在入座|返回靜心堂|隨息而坐，無需勉強。',
  en: 'Quiet hall|Explore|Sit|Ritual|Trace|Beads|Amoghasiddhi|Drag to rotate. Double-tap to reset.|Reset view|Ming dynasty, about 1403–1424. Scan by the Minneapolis Institute of Art. The gold finish is a digital interpretation. Drag to turn the figure or double-tap to reset. Choose Ritual to visit the main hall, or sit, trace the Heart Sutra and count beads here.|Close|Prayer beads|108 beads|Reset count|Round complete|min|Begin sitting|Solo|Together|Join anonymously. Only occupied seats are shared.|Solo mode. Follow the circle at your own pace.|Connection lost. Continuing solo.|Room full. You can still sit solo.|Cushion|End sitting|Breathe in|Breathe out|Sitting complete|Left|Quiet sitting|Tap or pull down to move a bead.|Together|Joining…|Back to quiet hall|Follow your breath at a comfortable pace.',
  ja: '静心堂|散策|坐禅|礼拝|写経|念珠|不空成就仏|ドラッグで回転、ダブルタップで正面へ|正面へ|明代の不空成就仏、1403～1424 年頃。ミネアポリス美術館による三次元スキャンに金色の彩色を施しました。ドラッグで回転、ダブルタップで正面へ。礼拝で本堂に入り、ここでは坐禅や写経、念珠を体験できます。|閉じる|念珠を繰る|百八珠|数え直す|一巡しました|分|坐禅を始める|一人で|一緒に|匿名で着座し、席の利用状況のみを共有します。|一人で、光の輪に合わせて自然に呼吸します。|接続が切れたため、一人で続けます。|満席です。一人で坐れます。|座布団|坐禅を終える|吸う|吐く|坐禅を終えました|残り|坐禅|タップまたは下に引いて一珠ずつ繰ります。|同座中|着座中|静心堂へ戻る|無理のない呼吸で。',
  th: 'หอสงบ|เดินชม|นั่งสมาธิ|ไหว้พระ|คัดสูตร|ลูกประคำ|พระอโมฆสิทธิพุทธะ|ลากเพื่อหมุน แตะสองครั้งเพื่อคืนตำแหน่ง|คืนตำแหน่ง|พระอโมฆสิทธิพุทธะ สมัยราชวงศ์หมิง ราว ค.ศ. 1403–1424 สแกนโดยสถาบันศิลปะมินนิแอโพลิส ลงสีทองแบบดิจิทัล ลากเพื่อหมุน แตะสองครั้งเพื่อคืนตำแหน่ง เลือกไหว้พระเพื่อเข้าวิหาร หรือฝึกสมาธิและคัดพระสูตรที่นี่|ปิด|นับลูกประคำ|108 เม็ด|เริ่มนับใหม่|ครบหนึ่งรอบ|นาที|เริ่มนั่งสมาธิ|นั่งคนเดียว|นั่งด้วยกัน|เข้าร่วมแบบไม่ระบุตัวตน แสดงเฉพาะที่นั่ง|นั่งคนเดียว หายใจตามธรรมชาติโดยดูวงแสง|ขาดการเชื่อมต่อ นั่งต่อคนเดียว|ที่นั่งเต็ม นั่งคนเดียวได้|เบาะ|จบสมาธิ|หายใจเข้า|หายใจออก|สิ้นสุดการนั่งสมาธิ|เวลาที่เหลือ|นั่งสมาธิ|แตะหรือเลื่อนลงเพื่อนับทีละเม็ด|นั่งด้วยกัน|กำลังเข้าร่วม|กลับหอสงบ|หายใจตามจังหวะที่สบาย',
};
export const quietWords = Object.fromEntries(
  Object.entries(rows).map(([tag, line]) => {
    const terms = line.split('|');
    if (terms.length !== keys.length) throw Error('Quiet hall translation: ' + tag);
    return [tag, Object.fromEntries(keys.map((key, i) => [key, terms[i]]))];
  })
);
