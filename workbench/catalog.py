"""Expanded progression catalog (Lv.1-24), achievements, and fishing-linked collectibles."""
from __future__ import annotations

MAX_LEVEL = 24

# Seeded scenes: (id, name, required_level, base_id, weather, time_mode, monitor_mode)
SCENE_SEEDS: list[tuple[str, str, int, str, str, str, str]] = [
    ("office", "基础工作室", 1, "office", "clear", "auto", "auto"),
    ("dual_monitor_office", "双屏工作室", 4, "office", "clear", "auto", "dual"),
    ("rainy_cafe_office", "听雨咖啡窗台", 6, "rainy_cafe", "rain", "auto", "auto"),
    ("sunset_office", "黄昏工作室", 8, "office", "clear", "dusk", "auto"),
    ("cozy_library_office", "暖木书屋工作室", 11, "cozy_library", "clear", "auto", "auto"),
    ("ocean_deck_office", "海景甲板工作室", 14, "ocean_deck", "clear", "day", "auto"),
    ("snowy_chalet_office", "雪霁暖窗工作室", 16, "snowy_chalet", "snow", "day", "auto"),
    ("aurora_night_office", "极光夜航工作室", 19, "aurora_night", "clear", "night", "auto"),
    ("misty_harbor_office", "晨雾海湾工作室", 22, "misty_harbor", "mist", "morning", "auto"),
]

# Seeded pelicans: (id, name, required_level, body_id, outfit_id)
PELICAN_SEEDS: list[tuple[str, str, int, str, str]] = [
    ("classic", "基础鹈鹕", 1, "classic", "default"),
    ("coffee_pelican", "咖啡鹈鹕", 5, "coffee", "coffee_outfit"),
    ("raincoat_pelican", "听雨风衣鹈鹕", 7, "raincoat", "rain_poncho"),
    ("explorer_pelican", "探索侦探鹈鹕", 9, "explorer", "explorer_vest"),
    ("scholar_pelican", "书屋学者鹈鹕", 11, "scholar", "scholar_cardigan"),
    ("captain_pelican", "航海船长鹈鹕", 14, "captain", "captain_coat"),
    ("starlight_pelican", "极光星航鹈鹕", 18, "starlight", "starlight_hoodie"),
    ("champion_pelican", "星耀庆典鹈鹕", 23, "champion", "champion_hoodie"),
]

# Seeded outfits: (id, name, required_level, pelican_id)
# Note: None pelican_id means universal across any pelican character.
OUTFIT_SEEDS: list[tuple[str, str, int, str | None]] = [
    ("default", "基础服装", 1, "classic"),
    ("coffee_outfit", "咖啡围裙", 5, None),
    ("rain_poncho", "暖黄听雨风衣", 7, None),
    ("explorer_vest", "探索观察风衣", 9, None),
    ("scholar_cardigan", "学院针织开衫", 11, None),
    ("captain_coat", "远航船长卫衣", 14, None),
    ("starlight_hoodie", "极光星图卫衣", 18, None),
    ("champion_hoodie", "星耀庆典礼服", 23, None),
]

# Seeded accessories: (id, name, required_level)
ACCESSORY_SEEDS: list[tuple[str, str, int]] = [
    ("aviator_glasses", "金丝圆框眼镜", 3),
    ("headphones", "耳机", 7),
    ("warm_scarf", "暖橙条纹围巾", 10),
    ("sailor_hat", "航海船长帽", 13),
    ("golden_crown", "渔夫黄金王冠", 16),
    ("feather_brooch", "银羽领航徽章", 21),
]

# Seeded decorations: (id, name, required_level, slot)
DECORATION_SEEDS: list[tuple[str, str, int, str]] = [
    ("green_plant", "植物", 1, "room"),
    ("lamp", "台灯", 2, "desk"),
    ("coffee_machine", "咖啡机", 3, "desk"),
    ("sticky_notes", "灵感彩色便签组", 4, "room"),
    ("succulent_trio", "多肉盆栽组", 4, "desk"),
    ("pomodoro_clock", "专注番茄钟", 5, "desk"),
    ("fish_tank", "鱼缸", 6, "room"),
    ("pourover_carafe", "手冲咖啡壶组", 8, "desk"),
    ("sprout_planter", "新芽成长陶盆", 9, "desk"),
    ("bookshelf", "书架", 10, "room"),
    ("nautical_globe", "航海地球仪", 12, "desk"),
    ("vinyl_player", "复古黑胶唱机", 15, "desk"),
    ("coral_aquarium", "深海珊瑚生态缸", 17, "room"),
    ("deep_pearl_shell", "深海夜明珠贝", 20, "desk"),
    ("feather_quill", "鹈鹕白羽纪念瓶", 22, "desk"),
    ("golden_rod_trophy", "黄金渔夫奖杯", 24, "desk"),
]

# Seeded ambient effects: (id, name, required_level)
EFFECT_SEEDS: list[tuple[str, str, int]] = [
    ("warm_sunbeams", "晨光微尘光束", 5),
    ("focus_sparkles", "专注星光", 9),
    ("sea_breeze_bubbles", "海风浮光气泡", 13),
    ("lofi_notes", "轻音律动音符", 16),
    ("snow_flurry", "瑞雪轻舞粒子", 17),
    ("aurora_glow", "极光流萤灯效", 24),
]

UNLOCK_CATALOG: list[dict] = [
    {"item_type": "decoration", "item_id": "green_plant", "name": "植物", "description": "给工作室添一盆蓬勃龟背竹绿植。", "required_level": 1},
    {"item_type": "decoration", "item_id": "lamp", "name": "台灯", "description": "温柔护眼的暖色工作台灯。", "required_level": 2},
    {"item_type": "decoration", "item_id": "coffee_machine", "name": "咖啡机", "description": "热气腾腾的鹈鹕手作咖啡站。", "required_level": 3},
    {"item_type": "accessory", "item_id": "aviator_glasses", "name": "金丝圆框眼镜", "description": "斯文专注的圆框工作眼镜，桌宠同步佩戴。", "required_level": 3},
    {"item_type": "scene", "item_id": "dual_monitor_office", "name": "双屏工作室", "description": "适配双屏高效工作的专属布局。", "required_level": 4},
    {"item_type": "decoration", "item_id": "sticky_notes", "name": "灵感彩色便签组", "description": "随手记录灵光一现的三色便签。", "required_level": 4},
    {"item_type": "decoration", "item_id": "succulent_trio", "name": "多肉盆栽组", "description": "窗台一角治愈系三联陶盆多肉。", "required_level": 4},
    {"item_type": "pelican", "item_id": "coffee_pelican", "name": "咖啡鹈鹕", "description": "手捧热咖啡杯的醇香慢享造型。", "required_level": 5},
    {"item_type": "outfit", "item_id": "coffee_outfit", "name": "咖啡围裙", "description": "温暖焦糖色咖啡师主题穿搭。", "required_level": 5},
    {"item_type": "decoration", "item_id": "pomodoro_clock", "name": "专注番茄钟", "description": "桌面机械番茄钟摆件（完成首个番茄钟亦可提前解锁）。", "required_level": 5},
    {"item_type": "effect", "item_id": "warm_sunbeams", "name": "晨光微尘光束", "description": "柔和丁达尔暖光洒在桌面。", "required_level": 5},
    {"item_type": "decoration", "item_id": "fish_tank", "name": "鱼缸", "description": "工作间波光粼粼的澄澈生态水景。", "required_level": 6},
    {"item_type": "scene", "item_id": "rainy_cafe_office", "name": "听雨咖啡窗台", "description": "雨滴轻敲玻璃窗的街角咖啡馆工位。", "required_level": 6},
    {"item_type": "accessory", "item_id": "headphones", "name": "耳机", "description": "专注心流时的降噪耳机，桌宠同步佩戴。", "required_level": 7},
    {"item_type": "pelican", "item_id": "raincoat_pelican", "name": "听雨风衣鹈鹕", "description": "身披暖黄连帽雨衣的元气小鹈鹕。", "required_level": 7},
    {"item_type": "outfit", "item_id": "rain_poncho", "name": "暖黄听雨风衣", "description": "防风温暖的听雨连帽外衣。", "required_level": 7},
    {"item_type": "scene", "item_id": "sunset_office", "name": "黄昏工作室", "description": "落日余晖洒满江面与木桌的暖金时刻。", "required_level": 8},
    {"item_type": "decoration", "item_id": "pourover_carafe", "name": "手冲咖啡壶组", "description": "玻璃手冲滤杯与胡桃木底座。", "required_level": 8},
    {"item_type": "pelican", "item_id": "explorer_pelican", "name": "探索侦探鹈鹕", "description": "手持黄铜放大镜洞察细节的探索家造型。", "required_level": 9},
    {"item_type": "outfit", "item_id": "explorer_vest", "name": "探索观察风衣", "description": "适合深度调研与代码排查的干练装束。", "required_level": 9},
    {"item_type": "decoration", "item_id": "sprout_planter", "name": "新芽成长陶盆", "description": "见证每日坚持生根发芽的绿意徽章盆栽。", "required_level": 9},
    {"item_type": "effect", "item_id": "focus_sparkles", "name": "专注星光", "description": "专注工作时出现的轻微环境与桌宠星光。", "required_level": 9},
    {"item_type": "decoration", "item_id": "bookshelf", "name": "书架", "description": "桌面精装参考书摞，让工作室更有书卷感。", "required_level": 10},
    {"item_type": "accessory", "item_id": "warm_scarf", "name": "暖橙条纹围巾", "description": "秋冬码字保暖条纹围巾，桌宠同步佩戴。", "required_level": 10},
    {"item_type": "scene", "item_id": "cozy_library_office", "name": "暖木书屋工作室", "description": "胡桃木阁楼书墙与拱窗午后暖光。", "required_level": 11},
    {"item_type": "pelican", "item_id": "scholar_pelican", "name": "书屋学者鹈鹕", "description": "焦糖针织开衫配圆框读书眼镜的学者造型。", "required_level": 11},
    {"item_type": "outfit", "item_id": "scholar_cardigan", "name": "学院针织开衫", "description": "温润百搭的学院风针织开衫。", "required_level": 11},
    {"item_type": "decoration", "item_id": "nautical_globe", "name": "航海地球仪", "description": "黄铜支架蔚蓝航海地球仪。", "required_level": 12},
    {"item_type": "accessory", "item_id": "sailor_hat", "name": "航海船长帽", "description": "蓝白镶金锚章水手帽，桌宠同步佩戴。", "required_level": 13},
    {"item_type": "effect", "item_id": "sea_breeze_bubbles", "name": "海风浮光气泡", "description": "轻盈晶莹的海岸微风气泡粒子。", "required_level": 13},
    {"item_type": "scene", "item_id": "ocean_deck_office", "name": "海景甲板工作室", "description": "推窗见碧海白帆与灯塔的海港木屋。", "required_level": 14},
    {"item_type": "pelican", "item_id": "captain_pelican", "name": "航海船长鹈鹕", "description": "头戴船长帽的远航领航员鹈鹕。", "required_level": 14},
    {"item_type": "outfit", "item_id": "captain_coat", "name": "远航船长卫衣", "description": "深海藏蓝抽绳船长连帽衫。", "required_level": 14},
    {"item_type": "decoration", "item_id": "vinyl_player", "name": "复古黑胶唱机", "description": "原木底座温暖旋转的黑胶唱片机。", "required_level": 15},
    {"item_type": "scene", "item_id": "snowy_chalet_office", "name": "雪霁暖窗工作室", "description": "窗外漫天飞雪与银装天际线，室内台灯融融。", "required_level": 16},
    {"item_type": "accessory", "item_id": "golden_crown", "name": "渔夫黄金王冠", "description": "荣耀闪耀的小皇冠（钓获黄金锦鲤亦可提前解锁）。", "required_level": 16},
    {"item_type": "effect", "item_id": "lofi_notes", "name": "轻音律动音符", "description": "伴随敲键轻轻飘浮的暖色音符。", "required_level": 16},
    {"item_type": "decoration", "item_id": "coral_aquarium", "name": "深海珊瑚生态缸", "description": "缤纷珊瑚礁生态玻璃缸（钓获稀有龙虾可提前解锁）。", "required_level": 17},
    {"item_type": "effect", "item_id": "snow_flurry", "name": "瑞雪轻舞粒子", "description": "静谧晶莹的冬日雪花微粒，桌宠同步飘落。", "required_level": 17},
    {"item_type": "pelican", "item_id": "starlight_pelican", "name": "极光星航鹈鹕", "description": "身着星座星图卫衣与金丝眼镜的观星鹈鹕。", "required_level": 18},
    {"item_type": "outfit", "item_id": "starlight_hoodie", "name": "极光星图卫衣", "description": "绘有金色星座连线的午夜靛蓝卫衣。", "required_level": 18},
    {"item_type": "scene", "item_id": "aurora_night_office", "name": "极光夜航工作室", "description": "全景天窗仰望璀璨星空与北极光带。", "required_level": 19},
    {"item_type": "decoration", "item_id": "deep_pearl_shell", "name": "深海夜明珠贝", "description": "散发柔光的珍珠母贝藏品（钓获深海珍珠可提前解锁）。", "required_level": 20},
    {"item_type": "accessory", "item_id": "feather_brooch", "name": "银羽领航徽章", "description": "镶嵌星辉的鹈鹕白羽胸针（钓获银羽飞鱼亦可提前解锁）。", "required_level": 21},
    {"item_type": "scene", "item_id": "misty_harbor_office", "name": "晨雾海湾工作室", "description": "薄雾轻笼静谧海湾与远方飞鸟的清晨书房。", "required_level": 22},
    {"item_type": "decoration", "item_id": "feather_quill", "name": "鹈鹕白羽纪念瓶", "description": "闪耀星芒的纯白羽毛藏品（钓获银羽飞鱼可提前解锁）。", "required_level": 22},
    {"item_type": "pelican", "item_id": "champion_pelican", "name": "星耀庆典鹈鹕", "description": "漫天星彩环绕的欢呼满级庆典造型。", "required_level": 23},
    {"item_type": "outfit", "item_id": "champion_hoodie", "name": "星耀庆典礼服", "description": "荣耀星光点缀的庆典主题连帽卫衣。", "required_level": 23},
    {"item_type": "decoration", "item_id": "golden_rod_trophy", "name": "黄金渔夫奖杯", "description": "传奇钓手专属纯金鱼竿底座奖杯（钓获黄金锦鲤可提前解锁）。", "required_level": 24},
    {"item_type": "effect", "item_id": "aurora_glow", "name": "极光流萤灯效", "description": "梦幻翠绿与星紫交织的极光流萤氛围。", "required_level": 24},
]

ACHIEVEMENT_CATALOG: list[dict] = [
    {"id": "first_session", "name": "第一次 Session", "description": "累计有效工作达到 1 分钟。", "condition": "active>=60", "xp": 25},
    {"id": "ten_hours", "name": "累计 10 小时", "description": "累计有效工作达到 10 小时。", "condition": "active>=36000", "xp": 100},
    {"id": "hundred_hours", "name": "累计 100 小时", "description": "累计有效工作达到 100 小时。", "condition": "active>=360000", "xp": 500},
    {"id": "multi_monitor", "name": "多显示器", "description": "检测到至少两块显示器。", "condition": "monitors>=2", "xp": 50},
    {"id": "seven_day_streak", "name": "连续 7 天", "description": "连续 7 天每天有超过 1 分钟有效工作。", "condition": "streak>=7", "xp": 100},
    {"id": "first_catch", "name": "初次出海", "description": "在桌面伴侣或工作室鱼篓中成功钓起第 1 条鱼获。", "condition": "catches>=1", "xp": 35},
    {"id": "master_angler", "name": "深海钓手", "description": "累计钓获达到 15 次或捕获稀有深海藏品。", "condition": "catches>=15", "xp": 120},
    {"id": "pouch_gourmet", "name": "大喉囊美食家", "description": "累计向小鹈鹕大喉囊投喂 5 条鲜鱼。", "condition": "fed>=5", "xp": 60},
    {"id": "first_pomodoro", "name": "番茄钟启航", "description": "完整专注完成第 1 个番茄钟。", "condition": "pomodoro>=1", "xp": 45},
    {"id": "ai_pair_coder", "name": "AI 结对先锋", "description": "通过 MCP 与 AI 编程伙伴协同工作满 5 分钟。", "condition": "ai_coding>=300", "xp": 80},
    {"id": "todo_finisher", "name": "待办清道夫", "description": "累计完成 5 次待办事项打卡。", "condition": "todos_done>=5", "xp": 50},
    {"id": "collector_legend", "name": "工作室收藏家", "description": "在成长中心累计解锁达到 20 件工作室内容。", "condition": "unlocks>=20", "xp": 120},
]

# Special early unlocks triggered when specific rare catches are caught in PelicanPet or Studio Quick-Cast
RARE_CATCH_UNLOCKS: dict[str, list[tuple[str, str]]] = {
    "lobster": [("decoration", "coral_aquarium")],
    "golden_koi": [("accessory", "golden_crown"), ("decoration", "golden_rod_trophy")],
    "deep_pearl": [("decoration", "deep_pearl_shell")],
    "silver_feather_fish": [("accessory", "feather_brooch"), ("decoration", "feather_quill")],
}

# Weighted sea-catch table for Studio Quick-Cast: (catch_id, name, rarity, base_weight, rare_flag)
FISHING_LOOT_TABLE: list[tuple[str, str, str, float, bool]] = [
    ("small_fry", "银鳞小鱼", "common", 42.0, False),
    ("silver_carp", "白羽银鲳", "common", 28.0, False),
    ("salmon", "琥珀三文鱼", "uncommon", 16.0, False),
    ("lobster", "深海红龙虾", "rare", 5.5, True),
    ("golden_koi", "黄金锦鲤", "epic", 4.0, True),
    ("silver_feather_fish", "银羽飞鱼", "epic", 2.8, True),
    ("deep_pearl", "深海夜明珠", "legendary", 1.7, True),
]
