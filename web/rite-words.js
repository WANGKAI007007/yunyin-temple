// Plain labels for the satellite halls. Quoted scripture is always read from
// copybook.js. The wishes below are prompts, never presented as scripture.
const rows = {
  'zh-Hans': [
    '弥勒殿|雨花殿|药师殿|观音殿|藏经阁|后山禅院|隋梅庭院',
    '布袋弥勒|四大天王|药师佛|白衣观音|文殊菩萨|不空成就佛|梅树',
    '离开|参拜|礼拜一次|礼拜中|礼毕|重新开始|收起|展开|次|已完成|继续|上页|下页',
    '供果结缘|苹果|蜜橘|寿桃|敬供|三果已供，愿与人分享欢喜。',
    '辨认法器|东方持国天王|南方增长天王|西方广目天王|北方多闻天王|琵琶|宝剑|龙|宝伞|所持的法器|这件法器属于|四方护持，愿风调雨顺。|合掌祈愿|心愿已默念',
    '七盏明灯|点一盏灯|七灯已明，愿众生身心安宁。',
    '一莲一愿|供一朵莲|写下心愿，也可默念|愿文不上传，离开本殿即清除。|默念|收起愿文|莲花已供，愿心常怀慈悲。',
    '展卷读经|般若波罗蜜多心经|唐 · 玄奘译|抄经|合卷',
    '静心片刻|独坐|同坐|拨念珠|随息一回|吸气|呼气|一息已过',
    '赏梅|初蕾|绽放|满枝|再看一朵|花开满枝',
  ],
  'zh-Hant': [
    '彌勒殿|雨花殿|藥師殿|觀音殿|藏經閣|後山禪院|隋梅庭院',
    '布袋彌勒|四大天王|藥師佛|白衣觀音|文殊菩薩|不空成就佛|梅樹',
    '離開|參拜|禮拜一次|禮拜中|禮畢|重新開始|收起|展開|次|已完成|繼續|上頁|下頁',
    '供果結緣|蘋果|蜜橘|壽桃|敬供|三果已供，願與人分享歡喜。',
    '辨認法器|東方持國天王|南方增長天王|西方廣目天王|北方多聞天王|琵琶|寶劍|龍|寶傘|所持的法器|這件法器屬於|四方護持，願風調雨順。|合掌祈願|心願已默念',
    '七盞明燈|點一盞燈|七燈已明，願眾生身心安寧。',
    '一蓮一願|供一朵蓮|寫下心願，也可默念|願文不上傳，離開本殿即清除。|默念|收起願文|蓮花已供，願心常懷慈悲。',
    '展卷讀經|般若波羅蜜多心經|唐 · 玄奘譯|抄經|合卷',
    '靜心片刻|獨坐|同坐|撥念珠|隨息一回|吸氣|呼氣|一息已過',
    '賞梅|初蕾|綻放|滿枝|再看一朵|花開滿枝',
  ],
  en: [
    'Maitreya Hall|Yuhua Hall|Medicine Hall|Guanyin Hall|Sutra Pavilion|Mountain Retreat|Plum Court',
    'Budai Maitreya|Four Heavenly Kings|Medicine Buddha|White-robed Guanyin|Manjushri|Amoghasiddhi|Plum tree',
    'Leave|Practice|Bow once|Bowing|Bow complete|Reset|Hide|Show|bows|Complete|Continue|Previous page|Next page',
    'Fruit offering|apple|mandarin|peach|Offer|Three fruits offered. May we share our joy.',
    'Meet the guardians|East · Dhritarashtra|South · Virudhaka|West · Virupaksha|North · Vaishravana|Pipa|Sword|Dragon|Parasol|Choose the emblem|This belongs to|May rains and winds come in season.|Make a wish|Wish made in silence',
    'Seven lamps|Light a lamp|All seven lamps glow. May all beings be at ease.',
    'A lotus and a wish|Offer a lotus|Write a wish or hold it in silence|Your text stays here and clears on exit.|In silence|Seal wish|Lotus offered. May compassion guide us.',
    'Open the scroll|Heart Sutra|Xuanzang · Chinese text|Trace|Roll up',
    'A moment of stillness|Sit solo|Sit together|Beads|One breath|Breathe in|Breathe out|One breath complete',
    'Plum blossoms|Buds|Blossoms|Full bloom|Next blossom|In full bloom',
  ],
  ja: [
    '弥勒殿|雨花殿|薬師殿|観音殿|蔵経閣|山奥の禅院|隋梅の庭',
    '布袋弥勒|四天王|薬師如来|白衣観音|文殊菩薩|不空成就如来|梅の木',
    '退出|参拝|一礼する|礼拝中|礼拝を終えました|やり直す|隠す|表示|回|完了|続ける|前の頁|次の頁',
    '果物を供える|りんご|みかん|桃|供える|三種のお供えを終えました。喜びを分かち合えますように。',
    '四天王の持ち物|東方持国天|南方増長天|西方広目天|北方多聞天|琵琶|剣|龍|傘|持ち物を選ぶ|持ち主|風雨が時にかないますように。|合掌して祈る|静かに祈りました',
    '七つの灯|一つ灯す|七灯がともりました。すべての命が安らかでありますように。',
    '蓮の花と願い|蓮を供える|願いを書くか、心の中で念じてください|願いは送信せず、退出時に消えます。|黙祷|願いを納める|蓮をお供えしました。慈しみの心が広がりますように。',
    '経巻を開く|般若心経|玄奘訳 · 中国語簡体字|写経|巻き戻す',
    '静かなひととき|一人で坐る|共に坐る|念珠|ひと呼吸|吸う|吐く|ひと呼吸を終えました',
    '観梅|つぼみ|開花|満開|次の花|満開の梅',
  ],
  th: [
    'วิหารพระเมตไตรย|วิหารอวี่ฮวา|วิหารพระไภษัชยคุรุ|วิหารกวนอิม|หอพระไตรปิฎก|อารามหลังเขา|สวนเหมย',
    'พระเมตไตรย|ท้าวจตุโลกบาล|พระไภษัชยคุรุ|กวนอิมชุดขาว|พระมัญชุศรี|พระอโมฆสิทธิพุทธะ|ต้นเหมย',
    'ออก|สักการะ|กราบหนึ่งครั้ง|กำลังกราบ|กราบแล้ว|เริ่มใหม่|ซ่อน|แสดง|ครั้ง|เสร็จแล้ว|ต่อไป|หน้าก่อน|หน้าถัดไป',
    'ถวายผลไม้|แอปเปิล|ส้ม|ท้อ|ถวาย|ถวายผลไม้ครบสามชนิด ขอให้แบ่งปันความสุขแก่กัน',
    'เลือกสิ่งที่ทรงถือ|ทิศตะวันออก · ท้าวธตรฐ|ทิศใต้ · ท้าววิรุฬหก|ทิศตะวันตก · ท้าววิรูปักษ์|ทิศเหนือ · ท้าวเวสสุวรรณ|พิณ|ดาบ|มังกร|ฉัตร|ทรงถือสิ่งใด|ผู้ถือคือ|ขอให้ฝนฟ้าตกตามฤดูกาล|พนมมืออธิษฐาน|อธิษฐานในใจแล้ว',
    'ประทีปเจ็ดดวง|จุดประทีป|จุดครบเจ็ดดวงแล้ว ขอให้สรรพสัตว์สงบสุข',
    'ดอกบัวและคำอธิษฐาน|ถวายดอกบัว|เขียนคำอธิษฐานหรือนึกในใจ|ข้อความอยู่ในหน้านี้และจะลบเมื่อออก|นึกในใจ|เก็บคำอธิษฐาน|ถวายบัวแล้ว ขอให้เปี่ยมด้วยเมตตา',
    'เปิดคัมภีร์|ปรัชญาปารมิตาหฤทัยสูตร|ฉบับพระเสวียนจั้ง · ภาษาจีน|คัดพระสูตร|ม้วนเก็บ',
    'ช่วงเวลาแห่งความสงบ|นั่งคนเดียว|นั่งร่วมกัน|ลูกประคำ|หนึ่งลมหายใจ|หายใจเข้า|หายใจออก|ครบหนึ่งลมหายใจ',
    'ชมดอกเหมย|ดอกตูม|ผลิบาน|บานเต็มกิ่ง|ดูดอกถัดไป|ดอกเหมยบานเต็มกิ่ง',
  ],
};
const groups = [
  'maitreya kings medicine guanyin manjusri zen plum',
  'budai guardians healer white wisdom statue tree',
  'exit practice bow bowing bowed reset hide show times done next prevPage nextPage',
  'fruit apple orange peach offer fruitDone',
  'tokens east south west north lute sword dragon parasol choose owner rain pray prayed',
  'lamps light lampDone',
  'lotus giveLotus write private silent seal lotusDone',
  'unroll sutra credit ink roll',
  'calm sit together count breath inhale exhale calmDone',
  'blossoms bud bloom branch more plumDone',
];
export const riteWords = Object.fromEntries(
  Object.entries(rows).map(([lang, lines]) => {
    const dict = {};
    groups.forEach((group, i) => {
      const keys = group.split(' '),
        values = lines[i].split('|');
      if (keys.length !== values.length) throw new Error('Rite translation ' + lang + ' ' + i);
      keys.forEach((key, j) => {
        dict[key] = values[j];
      });
    });
    return [lang, dict];
  })
);
