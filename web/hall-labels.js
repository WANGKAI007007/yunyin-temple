// Additional UI strings are plain text, including labels on invitation links.
const keys =
  'direct first observer group room invite copy copied main choose length hall create selected taken mine retry rest again expired private ready groupInfo one left network copyManually'.split(
    ' '
  );
const rows = {
  'zh-Hans':
    '直接礼拜|第一视角|人物视角|小组禅堂|云海禅堂|邀请同坐|复制邀请链接|已复制邀请链接|回到大众禅堂|轻点图中蒲团选座|静坐时长|大众禅堂|新建小组|已选|有人|我的席位|重新连接|本次静坐|再坐一会|席位已释放|匿名入座，仅共享座号、开始时间和时长。|入座同修|持链接且可访问本站的访客可加入。|已坐|剩余|暂时无法连接禅堂，请重试或独坐。|请复制下方链接',
  'zh-Hant':
    '直接禮拜|第一視角|人物視角|小組禪堂|雲海禪堂|邀請同坐|複製邀請連結|已複製邀請連結|回到大眾禪堂|輕點圖中蒲團選座|靜坐時長|大眾禪堂|建立小組|已選|有人|我的席位|重新連線|本次靜坐|再坐一會|席位已釋出|匿名入座，僅分享座號、開始時間和時長。|入座同修|持連結且可訪問本站的訪客可加入。|已坐|剩餘|暫時無法連線，請重試或獨坐。|請複製下方連結',
  en: 'Bow directly|First person|See figure|Group room|Cloud Hall|Invite others|Copy invitation|Invitation copied|Return to main hall|Pick a cushion in the scene|Duration|Main room|Create group|Selected|Occupied|Your seat|Reconnect|Your session|Sit again|Seat released|Only seat number, start time and duration are shared.|Take a seat|Visitors need both this link and access to the site.|Elapsed|Left|Room unavailable. Retry or sit solo.|Copy the link below',
  ja: 'すぐに礼拝|一人称視点|人物を表示|グループ禅堂|雲海禅堂|同座に招待|招待リンクをコピー|コピーしました|みんなの禅堂に戻る|座布団を選んでください|坐禅時間|みんなの禅堂|グループ作成|選択中|使用中|自分の席|再接続|今回の坐禅|もう一度|退席しました|席番号、開始時刻、時間のみ共有します。|着座する|参加にはリンクとサイトの閲覧権限が必要です。|経過|残り|接続できません。再試行するか一人で坐れます。|下のリンクをコピー',
  th: 'กราบทันที|มุมมองตนเอง|มุมมองบุคคล|ห้องกลุ่ม|ศาลาทะเลหมอก|เชิญนั่งด้วยกัน|คัดลอกลิงก์เชิญ|คัดลอกแล้ว|กลับห้องรวม|แตะเบาะในภาพเพื่อเลือก|ระยะเวลา|ห้องรวม|สร้างกลุ่ม|เลือกแล้ว|มีคนแล้ว|ที่นั่งของคุณ|เชื่อมต่อใหม่|การนั่งครั้งนี้|นั่งอีกครั้ง|คืนที่นั่งแล้ว|แชร์เพียงเลขที่นั่ง เวลาเริ่ม และระยะเวลา|เข้าร่วม|ผู้เข้าร่วมต้องมีลิงก์และสิทธิ์เข้าถึงเว็บไซต์|ผ่านไป|เหลือ|เชื่อมต่อไม่ได้ ลองอีกครั้งหรือนั่งคนเดียว|คัดลอกลิงก์ด้านล่าง',
};
export const hallLabels = Object.fromEntries(
  Object.entries(rows).map(([tag, str]) => {
    const terms = str.split('|');
    if (terms.length !== keys.length) throw Error('Missing hall label for ' + tag);
    return [tag, Object.fromEntries(keys.map((k, i) => [k, terms[i]]))];
  })
);
