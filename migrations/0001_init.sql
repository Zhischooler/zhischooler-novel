CREATE TABLE IF NOT EXISTS users (
  github_id TEXT PRIMARY KEY,
  login TEXT NOT NULL,
  name TEXT NOT NULL,
  avatar_url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS novels (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','pending','published','rejected')),
  description TEXT NOT NULL DEFAULT '',
  cover TEXT NOT NULL DEFAULT 'cover-south',
  tags TEXT NOT NULL DEFAULT '[]',
  rating TEXT NOT NULL DEFAULT '9.0',
  intro TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS novels_status_category_updated ON novels(status, category, updated_at DESC);
CREATE INDEX IF NOT EXISTS novels_title ON novels(title);

CREATE TABLE IF NOT EXISTS chapters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  chapter_order INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','pending','published','rejected')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(novel_id, chapter_order)
);
CREATE INDEX IF NOT EXISTS chapters_novel_status_order ON chapters(novel_id, status, chapter_order);

CREATE TABLE IF NOT EXISTS bookshelf (
  user_id TEXT NOT NULL REFERENCES users(github_id) ON DELETE CASCADE,
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(user_id, novel_id)
);
CREATE TABLE IF NOT EXISTS reading_progress (
  user_id TEXT NOT NULL REFERENCES users(github_id) ON DELETE CASCADE,
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  chapter_id INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(user_id, novel_id)
);

INSERT OR IGNORE INTO novels (id,title,author,category,status,description,cover,tags,rating,intro,created_by) VALUES
('wind-at-south','南风知我意','林间雾','都市','published','在海边小城的旧书店里，沈知意遇见了一个总在雨天来借书的人。一本被反复翻阅的旧诗集，让两颗慢慢靠近的心有了共同的注脚。','cover-south','["温柔治愈","双向奔赴"]','9.2','有些相遇，就像南风经过海面，不声不响，却让整个夏天都变得不同。','system'),
('star-map','星河邮差','七月青','奇幻','published','夜空中有一座不为人知的邮局，专门投递那些没能说出口的心愿。新来的邮差发现，自己的名字也出现在一封无人认领的信上。','cover-star','["星际幻想","温暖治愈"]','9.6','每一颗星星，都是一个抵达得太晚的愿望。','system'),
('old-alley','巷口的旧时光','陈皮糖','现实','published','老城区拆迁前的最后一个夏天，巷子里的人们各自收拾旧物，也重新拾起那些以为早已遗忘的故事。','cover-alley','["市井生活","群像"]','9.0','巷口的梧桐又长高了一截，而夏天好像从来没有离开过。','system'),
('moonlight-clinic','月光诊疗室','白瓷','悬疑','published','午夜才开门的诊疗室，只接待带着梦境前来的人。年轻医生顾迟渐渐发现，病历里记录的每个梦，都指向一桩未解之谜。','cover-moon','["都市奇谈","温情悬疑"]','9.4','今晚，你梦见了什么？','system');

INSERT OR IGNORE INTO chapters (novel_id,chapter_order,title,content,status) VALUES
('wind-at-south',1,'第一章 雨天的来客','六月的风带着潮湿的咸味，吹动了「拾页」门口那串旧风铃。沈知意抬起头时，门口站着一个撑黑伞的年轻人。\n\n“请问，《海边的卡夫卡》在哪一排？”\n\n他的声音很轻，像怕惊动书架间沉睡的灰尘。雨水沿着伞骨滑落，在木地板上留下几枚深色的圆点。','published'),
('wind-at-south',2,'第二章 书页里的字条','他又来了。这次没有下雨。\n\n沈知意在归还的书里发现一张折成方块的纸条，上面写着一行字：“如果海风有形状，大概就是你翻书时的样子。”\n\n没有署名。字迹清瘦，像一棵在风里站了很久的树。','published'),
('wind-at-south',3,'第三章 海岸线','周末的海边比平日安静。沈知意把那张纸条夹进了自己的日记本，假装只是因为它很适合做书签。\n\n“你也喜欢在涨潮前来看海吗？”身后有人问。她回过头，看见那把熟悉的黑伞。','published'),
('wind-at-south',4,'第四章 夏日来信','信封没有寄件人的名字，只有一枚被海水洗得发白的贝壳。里面是一张车票，目的地是北方。\n\n沈知意把车票放在柜台上，看了很久。窗外，南风正把树影吹向远方。','published'),
('star-map',1,'第一章 夜班邮局','林渡第一次看见那座邮局，是在凌晨三点十七分。它悬在城市上空，门牌上写着“银河第七码头”。\n\n柜台后坐着一位戴月亮胸针的老人。他把一枚铜钥匙递过来：“从今晚起，你负责送信。”','published'),
('star-map',2,'第二章 没有地址的信','抽屉里有一封没有地址的信，信封上的收件人写着林渡。\n\n他盯着那两个字看了很久。自己的字迹他当然认得，可他不记得写过这样的信。邮戳上的日期，是十年前的今天。','published'),
('star-map',3,'第三章 一颗迟到的星','信要送到一颗正在熄灭的星星上。林渡沿着银河走了整整一夜，终于在天亮前找到那盏微弱的灯。\n\n星星说：“谢谢你，我等这句话很久了。”','published'),
('star-map',4,'第四章 寄给明天','信的最后写着：“如果你读到这里，请记得替自己留一个愿望。”林渡抬起头，银河的尽头亮起了新的光。','published'),
('old-alley',1,'第一章 梧桐树下','巷口贴出了拆迁公告。王奶奶把老花镜往鼻梁上推了推，读完之后没说话，只转身去浇她那盆养了二十年的栀子花。\n\n“搬走了也能种。”她说。','published'),
('old-alley',2,'第二章 照相馆','街尾的照相馆只剩最后一卷胶卷。老板老周说，要把它留给巷子里的人。于是每家每户都来拍一张，背景是那堵斑驳的蓝墙。','published'),
('old-alley',3,'第三章 一桌饭','搬家前的最后一顿饭，整条巷子的人都来了。桌子从院里摆到门口，菜从自家端到邻居家。没有人提告别，大家都在说下次见。','published'),
('old-alley',4,'第四章 新地址','新地址写在纸条上，纸条贴在冰箱上。王奶奶把它抄了三遍，最后一遍夹进了那本旧相册。','published'),
('moonlight-clinic',1,'第一章 午夜来客','诊疗室的门铃在零点响起。顾迟抬头，看见一个穿着湿透风衣的女孩。她说自己每晚都梦见同一扇门。\n\n“门后面有什么？”\n\n女孩摇头：“我一直没敢打开。”','published'),
('moonlight-clinic',2,'第二章 病历编号17','十七号病历已经空了三年。顾迟翻开它，里面只有一张泛黄的照片：一扇旧木门，门把手上系着红线。','published'),
('moonlight-clinic',3,'第三章 雨声','女孩再次出现时，窗外没有下雨，诊疗室里却响起了雨声。顾迟终于想起那张照片上的地方，曾经是他童年住过的街区。','published'),
('moonlight-clinic',4,'第四章 门后','门后没有怪物，只有一间被时间遗忘的房间。房间里放着一盏灯，灯下有封写给“迟迟”的信。','published');
