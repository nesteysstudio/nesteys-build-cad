/* ==========================================================================
   Nesteys Build — Палитры, градиенты, текстуризатор стен и пипетка
   (js/palette-tool.js) v1.2 (Облако Supabase + резерв localStorage + ссылки)
   Использует js/textures.js и (опционально) js/auth.js (window.NesteysAuth).
   ========================================================================== */

(function () {
  "use strict";

  const LOCAL_STORAGE_KEY = "nesteys_saved_palettes_v1";

  const CATEGORIES = [
    { id: "all", label: "Все" },
    { id: "stone", label: "Камень" },
    { id: "concrete", label: "Бетон" },
    { id: "terracotta", label: "Терракота" },
    { id: "brick", label: "Кирпич" },
    { id: "wood", label: "Дерево" },
    { id: "metal", label: "Металл / Медь" },
    { id: "wool", label: "Шерсть" },
    { id: "nature", label: "Грунт / Природа" },
    { id: "light", label: "Свет" }
  ];

  // Каталог строительных блоков Minecraft Java Edition (точные средние цвета)
  // Флаги: s = ступени/плиты, w = ограды/заборы, g = сыпучий, sm = гладкая фактура
  const RAW_BLOCKS = [
    ["minecraft:stone", "Камень", "stone", "#7D7D7D", 1, 0, 0, 0],
    ["minecraft:smooth_stone", "Гладкий камень", "stone", "#9F9F9F", 1, 0, 0, 1],
    ["minecraft:cobblestone", "Булыжник", "stone", "#7F7F7F", 1, 1, 0, 0],
    ["minecraft:mossy_cobblestone", "Замшелый булыжник", "stone", "#6E765E", 1, 1, 0, 0],
    ["minecraft:andesite", "Андезит", "stone", "#888888", 1, 1, 0, 0],
    ["minecraft:polished_andesite", "Полированный андезит", "stone", "#848685", 1, 0, 0, 1],
    ["minecraft:diorite", "Диорит", "stone", "#BCBCBC", 1, 1, 0, 0],
    ["minecraft:polished_diorite", "Полированный диорит", "stone", "#C0C1C2", 1, 0, 0, 1],
    ["minecraft:granite", "Гранит", "stone", "#956755", 1, 1, 0, 0],
    ["minecraft:polished_granite", "Полированный гранит", "stone", "#9A6A59", 1, 0, 0, 1],
    ["minecraft:tuff", "Туф", "stone", "#6C6D66", 1, 1, 0, 0],
    ["minecraft:polished_tuff", "Полированный туф", "stone", "#616863", 1, 1, 0, 1],
    ["minecraft:tuff_bricks", "Туфовый кирпич", "brick", "#626761", 1, 1, 0, 0],
    ["minecraft:calcite", "Кальцит", "stone", "#DFE0DC", 0, 0, 0, 0],
    ["minecraft:dripstone_block", "Натёчный камень", "stone", "#866B5C", 0, 0, 0, 0],
    ["minecraft:deepslate", "Глубинный сланец", "stone", "#505052", 0, 0, 0, 0],
    ["minecraft:cobbled_deepslate", "Колотый глубин. сланец", "stone", "#4D4D50", 1, 1, 0, 0],
    ["minecraft:polished_deepslate", "Полир. глубин. сланец", "stone", "#484849", 1, 1, 0, 1],
    ["minecraft:deepslate_bricks", "Глубин. кам. кирпич", "brick", "#464647", 1, 1, 0, 0],
    ["minecraft:deepslate_tiles", "Глубинная плитка", "brick", "#363637", 1, 1, 0, 0],
    ["minecraft:blackstone", "Чернит", "stone", "#2A2429", 1, 1, 0, 0],
    ["minecraft:polished_blackstone", "Полированный чернит", "stone", "#353038", 1, 1, 0, 1],
    ["minecraft:polished_blackstone_bricks", "Кирпич из чернита", "brick", "#302A31", 1, 1, 0, 0],
    ["minecraft:basalt", "Базальт", "stone", "#49484D", 0, 0, 0, 0],
    ["minecraft:smooth_basalt", "Гладкий базальт", "stone", "#48484E", 0, 0, 0, 1],
    ["minecraft:polished_basalt", "Полированный базальт", "stone", "#58585B", 0, 0, 0, 1],
    ["minecraft:sandstone", "Песчаник", "stone", "#DFD6AA", 1, 1, 0, 0],
    ["minecraft:smooth_sandstone", "Гладкий песчаник", "stone", "#E0D6AA", 1, 0, 0, 1],
    ["minecraft:red_sandstone", "Красный песчаник", "stone", "#B56120", 1, 1, 0, 0],
    ["minecraft:smooth_red_sandstone", "Гладкий кр. песчаник", "stone", "#B56220", 1, 0, 0, 1],
    ["minecraft:quartz_block", "Кварцевый блок", "stone", "#ECE6DF", 1, 0, 0, 1],
    ["minecraft:smooth_quartz", "Гладкий кварц", "stone", "#ECE6DE", 1, 0, 0, 1],
    ["minecraft:quartz_bricks", "Кварцевый кирпич", "brick", "#EAE5DD", 0, 0, 0, 1],
    ["minecraft:bone_block", "Костный блок", "stone", "#D1CEB3", 0, 0, 0, 0],
    ["minecraft:prismarine", "Призмарин", "stone", "#639C97", 1, 1, 0, 0],
    ["minecraft:prismarine_bricks", "Призмариновый кирпич", "brick", "#63AB9E", 1, 0, 0, 0],
    ["minecraft:dark_prismarine", "Тёмный призмарин", "brick", "#335B4B", 1, 0, 0, 0],
    ["minecraft:end_stone", "Эндерняк", "stone", "#DBDE9E", 0, 0, 0, 0],
    ["minecraft:end_stone_bricks", "Эндерняковый кирпич", "brick", "#DAE0A2", 1, 1, 0, 0],

    ["minecraft:stone_bricks", "Каменный кирпич", "brick", "#7A797A", 1, 1, 0, 0],
    ["minecraft:mossy_stone_bricks", "Замшелый кам. кирпич", "brick", "#737969", 1, 1, 0, 0],
    ["minecraft:cracked_stone_bricks", "Потреск. кам. кирпич", "brick", "#767576", 0, 0, 0, 0],
    ["minecraft:bricks", "Кирпич", "brick", "#966153", 1, 1, 0, 0],
    ["minecraft:mud_bricks", "Саманный кирпич", "brick", "#89674F", 1, 1, 0, 0],
    ["minecraft:packed_mud", "Утрамбованная грязь", "brick", "#8E6A4F", 0, 0, 0, 0],
    ["minecraft:nether_bricks", "Незерский кирпич", "brick", "#2C151A", 1, 1, 0, 0],
    ["minecraft:red_nether_bricks", "Красный незер. кирпич", "brick", "#450709", 1, 1, 0, 0],

    ["minecraft:white_concrete", "Белый бетон", "concrete", "#CFD5D6", 0, 0, 0, 1],
    ["minecraft:light_gray_concrete", "Светло-серый бетон", "concrete", "#7D7D73", 0, 0, 0, 1],
    ["minecraft:gray_concrete", "Серый бетон", "concrete", "#36393D", 0, 0, 0, 1],
    ["minecraft:black_concrete", "Чёрный бетон", "concrete", "#080A0F", 0, 0, 0, 1],
    ["minecraft:brown_concrete", "Коричневый бетон", "concrete", "#603B1F", 0, 0, 0, 1],
    ["minecraft:red_concrete", "Красный бетон", "concrete", "#8E2020", 0, 0, 0, 1],
    ["minecraft:orange_concrete", "Оранжевый бетон", "concrete", "#E06101", 0, 0, 0, 1],
    ["minecraft:yellow_concrete", "Жёлтый бетон", "concrete", "#F0AF15", 0, 0, 0, 1],
    ["minecraft:lime_concrete", "Лаймовый бетон", "concrete", "#5EA818", 0, 0, 0, 1],
    ["minecraft:green_concrete", "Зелёный бетон", "concrete", "#495B24", 0, 0, 0, 1],
    ["minecraft:cyan_concrete", "Бирюзовый бетон", "concrete", "#157788", 0, 0, 0, 1],
    ["minecraft:light_blue_concrete", "Голубой бетон", "concrete", "#2389C6", 0, 0, 0, 1],
    ["minecraft:blue_concrete", "Синий бетон", "concrete", "#2C2E8F", 0, 0, 0, 1],
    ["minecraft:purple_concrete", "Фиолетовый бетон", "concrete", "#641F9C", 0, 0, 0, 1],
    ["minecraft:magenta_concrete", "Пурпурный бетон", "concrete", "#A9309F", 0, 0, 0, 1],
    ["minecraft:pink_concrete", "Розовый бетон", "concrete", "#D5658E", 0, 0, 0, 1],
    ["minecraft:white_concrete_powder", "Белый сухой бетон", "concrete", "#E1E3E3", 0, 0, 1, 0],
    ["minecraft:light_gray_concrete_powder", "Св.-серый сухой бетон", "concrete", "#9A9A94", 0, 0, 1, 0],
    ["minecraft:gray_concrete_powder", "Серый сухой бетон", "concrete", "#4C5154", 0, 0, 1, 0],
    ["minecraft:black_concrete_powder", "Чёрный сухой бетон", "concrete", "#191A1F", 0, 0, 1, 0],
    ["minecraft:brown_concrete_powder", "Коричн. сухой бетон", "concrete", "#7D5435", 0, 0, 1, 0],
    ["minecraft:red_concrete_powder", "Красный сухой бетон", "concrete", "#A83632", 0, 0, 1, 0],
    ["minecraft:orange_concrete_powder", "Оранж. сухой бетон", "concrete", "#E3831F", 0, 0, 1, 0],
    ["minecraft:yellow_concrete_powder", "Жёлтый сухой бетон", "concrete", "#E8C736", 0, 0, 1, 0],
    ["minecraft:cyan_concrete_powder", "Бирюз. сухой бетон", "concrete", "#24939D", 0, 0, 1, 0],
    ["minecraft:light_blue_concrete_powder", "Голубой сухой бетон", "concrete", "#4AB4D5", 0, 0, 1, 0],
    ["minecraft:blue_concrete_powder", "Синий сухой бетон", "concrete", "#4649A6", 0, 0, 1, 0],

    ["minecraft:terracotta", "Терракота", "terracotta", "#985E43", 0, 0, 0, 1],
    ["minecraft:white_terracotta", "Белая терракота", "terracotta", "#D1B2A1", 0, 0, 0, 1],
    ["minecraft:light_gray_terracotta", "Светло-серая терракота", "terracotta", "#876A61", 0, 0, 0, 1],
    ["minecraft:gray_terracotta", "Серая терракота", "terracotta", "#392A23", 0, 0, 0, 1],
    ["minecraft:black_terracotta", "Чёрная терракота", "terracotta", "#251610", 0, 0, 0, 1],
    ["minecraft:brown_terracotta", "Коричневая терракота", "terracotta", "#4D3323", 0, 0, 0, 1],
    ["minecraft:red_terracotta", "Красная терракота", "terracotta", "#8F3D2E", 0, 0, 0, 1],
    ["minecraft:orange_terracotta", "Оранжевая терракота", "terracotta", "#A15325", 0, 0, 0, 1],
    ["minecraft:yellow_terracotta", "Жёлтая терракота", "terracotta", "#BA8523", 0, 0, 0, 1],
    ["minecraft:lime_terracotta", "Лаймовая терракота", "terracotta", "#677534", 0, 0, 0, 1],
    ["minecraft:green_terracotta", "Зелёная терракота", "terracotta", "#4C532A", 0, 0, 0, 1],
    ["minecraft:cyan_terracotta", "Бирюзовая терракота", "terracotta", "#565B5B", 0, 0, 0, 1],
    ["minecraft:light_blue_terracotta", "Голубая терракота", "terracotta", "#716C89", 0, 0, 0, 1],
    ["minecraft:blue_terracotta", "Синяя терракота", "terracotta", "#4A3B5B", 0, 0, 0, 1],
    ["minecraft:purple_terracotta", "Фиолетовая терракота", "terracotta", "#764656", 0, 0, 0, 1],
    ["minecraft:pink_terracotta", "Розовая терракота", "terracotta", "#A14E4E", 0, 0, 0, 1],

    ["minecraft:oak_planks", "Дубовые доски", "wood", "#A2824E", 1, 1, 0, 1],
    ["minecraft:spruce_planks", "Еловые доски", "wood", "#725430", 1, 1, 0, 1],
    ["minecraft:birch_planks", "Берёзовые доски", "wood", "#C0AF79", 1, 1, 0, 1],
    ["minecraft:jungle_planks", "Доски троп. дерева", "wood", "#A07350", 1, 1, 0, 1],
    ["minecraft:acacia_planks", "Акациевые доски", "wood", "#A85A32", 1, 1, 0, 1],
    ["minecraft:dark_oak_planks", "Доски тёмного дуба", "wood", "#422B14", 1, 1, 0, 1],
    ["minecraft:mangrove_planks", "Мангровые доски", "wood", "#753630", 1, 1, 0, 1],
    ["minecraft:cherry_planks", "Вишнёвые доски", "wood", "#E2B2AC", 1, 1, 0, 1],
    ["minecraft:bamboo_planks", "Бамбуковые доски", "wood", "#C1AD50", 1, 1, 0, 1],
    ["minecraft:crimson_planks", "Багровые доски", "wood", "#653046", 1, 1, 0, 1],
    ["minecraft:warped_planks", "Искажённые доски", "wood", "#2B6863", 1, 1, 0, 1],
    ["minecraft:stripped_oak_log", "Обтёс. дубовое бревно", "wood", "#B19056", 0, 0, 0, 1],
    ["minecraft:stripped_spruce_log", "Обтёс. еловое бревно", "wood", "#735934", 0, 0, 0, 1],
    ["minecraft:stripped_birch_log", "Обтёс. берёзовое бревно", "wood", "#C4B076", 0, 0, 0, 1],
    ["minecraft:stripped_dark_oak_log", "Обтёс. бревно тёмн. дуба", "wood", "#483824", 0, 0, 0, 1],
    ["minecraft:oak_log", "Дубовое бревно", "wood", "#6D5532", 0, 0, 0, 0],
    ["minecraft:spruce_log", "Еловое бревно", "wood", "#3A2510", 0, 0, 0, 0],
    ["minecraft:birch_log", "Берёзовое бревно", "wood", "#D8D7D2", 0, 0, 0, 0],

    ["minecraft:iron_block", "Железный блок", "metal", "#DCDCDC", 0, 0, 0, 1],
    ["minecraft:copper_block", "Медный блок", "metal", "#C06B4F", 1, 0, 0, 1],
    ["minecraft:exposed_copper", "Потемневшая медь", "metal", "#A17D67", 1, 0, 0, 1],
    ["minecraft:weathered_copper", "Состаренная медь", "metal", "#6C996E", 1, 0, 0, 1],
    ["minecraft:oxidized_copper", "Окисленная медь", "metal", "#52A284", 1, 0, 0, 1],
    ["minecraft:cut_copper", "Резная медь", "metal", "#BF6A50", 1, 0, 0, 0],
    ["minecraft:oxidized_cut_copper", "Резная окисл. медь", "metal", "#4F997E", 1, 0, 0, 0],
    ["minecraft:gold_block", "Золотой блок", "metal", "#F6D03D", 0, 0, 0, 1],
    ["minecraft:netherite_block", "Незеритовый блок", "metal", "#423D3F", 0, 0, 0, 1],

    ["minecraft:white_wool", "Белая шерсть", "wool", "#E9ECEC", 0, 0, 0, 0],
    ["minecraft:light_gray_wool", "Светло-серая шерсть", "wool", "#8E8E86", 0, 0, 0, 0],
    ["minecraft:gray_wool", "Серая шерсть", "wool", "#3E4447", 0, 0, 0, 0],
    ["minecraft:black_wool", "Чёрная шерсть", "wool", "#141519", 0, 0, 0, 0],
    ["minecraft:brown_wool", "Коричневая шерсть", "wool", "#724728", 0, 0, 0, 0],
    ["minecraft:red_wool", "Красная шерсть", "wool", "#A02722", 0, 0, 0, 0],
    ["minecraft:orange_wool", "Оранжевая шерсть", "wool", "#F07613", 0, 0, 0, 0],
    ["minecraft:yellow_wool", "Жёлтая шерсть", "wool", "#F8C527", 0, 0, 0, 0],
    ["minecraft:green_wool", "Зелёная шерсть", "wool", "#546D1B", 0, 0, 0, 0],
    ["minecraft:cyan_wool", "Бирюзовая шерсть", "wool", "#158991", 0, 0, 0, 0],
    ["minecraft:light_blue_wool", "Голубая шерсть", "wool", "#3AAFD9", 0, 0, 0, 0],
    ["minecraft:blue_wool", "Синяя шерсть", "wool", "#35399D", 0, 0, 0, 0],

    ["minecraft:dirt", "Земля", "nature", "#866043", 0, 0, 0, 0],
    ["minecraft:coarse_dirt", "Каменистая земля", "nature", "#77553B", 0, 0, 0, 0],
    ["minecraft:rooted_dirt", "Корнистая земля", "nature", "#90674C", 0, 0, 0, 0],
    ["minecraft:mud", "Грязь", "nature", "#3C393C", 0, 0, 0, 1],
    ["minecraft:clay", "Глина", "nature", "#A0A6B3", 0, 0, 0, 1],
    ["minecraft:gravel", "Гравий", "nature", "#837F7E", 0, 0, 1, 0],
    ["minecraft:sand", "Песок", "nature", "#DBD3A0", 0, 0, 1, 0],
    ["minecraft:red_sand", "Красный песок", "nature", "#BE6621", 0, 0, 1, 0],
    ["minecraft:snow_block", "Снежный блок", "nature", "#F9FEFE", 0, 0, 0, 1],
    ["minecraft:moss_block", "Блок мха", "nature", "#596D2D", 0, 0, 0, 0],
    ["minecraft:grass_block", "Дёрн (газон)", "nature", "#6EAE45", 0, 0, 0, 0],
    ["minecraft:packed_ice", "Плотный лёд", "nature", "#8DA8E4", 0, 0, 0, 1],
    ["minecraft:blue_ice", "Синий лёд", "nature", "#74A7FD", 0, 0, 0, 1],

    ["minecraft:sea_lantern", "Морской фонарь", "light", "#B1CAC4", 0, 0, 0, 1],
    ["minecraft:ochre_froglight", "Охристая квампа", "light", "#F5E3A4", 0, 0, 0, 1],
    ["minecraft:glowstone", "Светокамень", "light", "#AB8354", 0, 0, 0, 0]
  ];

  const PRESETS = [
    {
      title: "Панелька 1-464 · Классика",
      desc: "Серый андезит, камень, гладкий камень и потёртые вкрапления сухого бетона.",
      mode: "mix",
      blocks: [
        { id: "minecraft:andesite", weight: 45 },
        { id: "minecraft:stone", weight: 25 },
        { id: "minecraft:polished_andesite", weight: 15 },
        { id: "minecraft:light_gray_concrete_powder", weight: 15 }
      ]
    },
    {
      title: "Панелька · Белая плитка",
      desc: "Светлый фасад старых 5- и 9-этажек из кальцита, диорита и белой терракоты.",
      mode: "mix",
      blocks: [
        { id: "minecraft:calcite", weight: 35 },
        { id: "minecraft:diorite", weight: 25 },
        { id: "minecraft:polished_diorite", weight: 20 },
        { id: "minecraft:white_concrete", weight: 20 }
      ]
    },
    {
      title: "Современный ЖК · Контраст",
      desc: "Тёплый акцент + чистый светлый фасад + тёмный сланцевый цоколь.",
      mode: "gradient",
      start: "minecraft:smooth_quartz",
      mid: "minecraft:white_terracotta",
      end: "minecraft:deepslate_bricks",
      steps: 7
    },
    {
      title: "Асфальт и трасса Чертоги",
      desc: "Неоднородное дорожное полотно без скучной «решётки» для проспектов и дворов.",
      mode: "mix",
      blocks: [
        { id: "minecraft:gray_concrete", weight: 40 },
        { id: "minecraft:gray_concrete_powder", weight: 30 },
        { id: "minecraft:deepslate", weight: 15 },
        { id: "minecraft:cyan_terracotta", weight: 15 }
      ]
    },
    {
      title: "Кирпичный дом / Промзона",
      desc: "Живая кирпичная кладка с переходом от гранита и терракоты к тёмному цоколю.",
      mode: "gradient",
      start: "minecraft:bricks",
      mid: "minecraft:granite",
      end: "minecraft:deepslate_bricks",
      steps: 7
    },
    {
      title: "Состаренная медная крыша",
      desc: "Плавное окисление меди от свежего металла до зелёно-бирюзовой патины.",
      mode: "gradient",
      start: "minecraft:copper_block",
      mid: "minecraft:weathered_copper",
      end: "minecraft:oxidized_copper",
      steps: 6
    },
    {
      title: "❄ Зимняя панелька в снегу",
      desc: "Запорошённый серый фасад 1-464 с сугробами на карнизах, цоколе и откосах.",
      mode: "mix",
      blocks: [
        { id: "minecraft:andesite", weight: 35 },
        { id: "minecraft:calcite", weight: 25 },
        { id: "minecraft:diorite", weight: 20 },
        { id: "minecraft:snow_block", weight: 20 }
      ]
    },
    {
      title: "❄ Праздничная подсветка площади",
      desc: "Тёплые огни новогодней площади, гирлянды, красные акценты и ледяное свечение.",
      mode: "mix",
      blocks: [
        { id: "minecraft:ochre_froglight", weight: 30 },
        { id: "minecraft:sea_lantern", weight: 25 },
        { id: "minecraft:red_concrete", weight: 25 },
        { id: "minecraft:gold_block", weight: 20 }
      ]
    },
    {
      title: "❄ Заледенелая дорога",
      desc: "Переход от свежего снега на обочине и наледи к укатанному зимнему асфальту.",
      mode: "gradient",
      start: "minecraft:snow_block",
      mid: "minecraft:packed_ice",
      end: "minecraft:gray_concrete",
      steps: 6
    }
  ];

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return [128, 128, 128];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHex(r, g, b) {
    const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
    return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
  }

  function rgbToLab(r, g, b) {
    let sr = r / 255, sg = g / 255, sb = b / 255;
    sr = sr > 0.04045 ? Math.pow((sr + 0.055) / 1.055, 2.4) : sr / 12.92;
    sg = sg > 0.04045 ? Math.pow((sg + 0.055) / 1.055, 2.4) : sg / 12.92;
    sb = sb > 0.04045 ? Math.pow((sb + 0.055) / 1.055, 2.4) : sb / 12.92;
    let x = (sr * 0.4124 + sg * 0.3576 + sb * 0.1805) / 0.95047;
    let y = (sr * 0.2126 + sg * 0.7152 + sb * 0.0722) / 1.00000;
    let z = (sr * 0.0193 + sg * 0.1192 + sb * 0.9505) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fx = f(x), fy = f(y), fz = f(z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }

  function labDist(a, b) {
    const dl = a[0] - b[0], da = a[1] - b[1], db = a[2] - b[2];
    return Math.sqrt(dl * dl + da * da + db * db);
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h * 360, s * 100, l * 100];
  }

  const BLOCKS = RAW_BLOCKS.map(([id, name, cat, hex, s, w, g, sm]) => {
    const rgb = hexToRgb(hex);
    return {
      id,
      shortId: id.replace(/^minecraft:/, ""),
      name,
      cat,
      hex: hex.toUpperCase(),
      rgb,
      lab: rgbToLab(rgb[0], rgb[1], rgb[2]),
      hsl: rgbToHsl(rgb[0], rgb[1], rgb[2]),
      stairs: Boolean(s),
      walls: Boolean(w),
      gravity: Boolean(g),
      smooth: Boolean(sm),
      role: cat === "nature" && id.includes("grass") ? "park" : "wall"
    };
  });

  const BLOCK_MAP = new Map(BLOCKS.map((b) => [b.id, b]));
  const texEngine = () => window.NesteysCAD?.textures || null;
  const authEngine = () => window.NesteysAuth || null;
  const swatchCache = new Map();

  const state = {
    tab: "match",
    cat: "all",
    search: "",
    filterStairs: false,
    filterNoGravity: false,
    selectedId: "minecraft:andesite",

    wallMode: "gradient",
    gradStart: "minecraft:calcite",
    gradMid: "minecraft:andesite",
    gradUseMid: false,
    gradEnd: "minecraft:deepslate_bricks",
    gradSteps: 7,
    gradDir: "vertical",
    gradNoGravity: false,
    gradSmoothOnly: false,
    gradOverrides: {},

    mixItems: [
      { id: "minecraft:andesite", weight: 45 },
      { id: "minecraft:stone", weight: 25 },
      { id: "minecraft:polished_andesite", weight: 15 },
      { id: "minecraft:light_gray_concrete_powder", weight: 15 }
    ],

    noise: 45,
    wallW: 16,
    wallH: 16,
    showGrid: true,
    seed: 1337,

    pickerHex: "#8C8F92",
    modalTarget: null,
    modalSearch: "",

    savedList: [],
    savedSource: "local",
    savedLoading: false
  };

  const els = {};
  let toastTimer = null;

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function showToast(msg, ms = 3200) {
    if (!els.toolToast) return;
    els.toolToast.textContent = msg;
    els.toolToast.hidden = false;
    clearTimeout(toastTimer);
    if (ms > 0) toastTimer = setTimeout(() => { els.toolToast.hidden = true; }, ms);
  }

  function getBlockTile(block) {
    const te = texEngine();
    if (!te?.getTileCanvas || !block) return null;
    return te.getTileCanvas(block.id, block.role, "side") || te.getTileCanvas(block.id, block.role, "top");
  }

  function resyncColorsFromPack() {
    const te = texEngine();
    const isCustom = te?.getStatus?.().mode === "custom";
    BLOCKS.forEach((b, idx) => {
      const origHex = RAW_BLOCKS[idx][3];
      let rgb = hexToRgb(origHex);
      if (isCustom) {
        const tile = getBlockTile(b);
        if (tile) {
          try {
            const g = tile.getContext("2d");
            const data = g.getImageData(0, 0, tile.width, tile.height).data;
            let rs = 0, gs = 0, bs = 0, cnt = 0;
            for (let i = 0; i < data.length; i += 4) {
              if (data[i + 3] < 128) continue;
              rs += data[i]; gs += data[i + 1]; bs += data[i + 2]; cnt++;
            }
            if (cnt > 0) rgb = [Math.round(rs / cnt), Math.round(gs / cnt), Math.round(bs / cnt)];
          } catch (_) {}
        }
      }
      b.rgb = rgb;
      b.hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
      b.lab = rgbToLab(rgb[0], rgb[1], rgb[2]);
      b.hsl = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    });
  }

  function getSwatchStyle(block) {
    if (!block) return "background:#555;";
    const te = texEngine();
    const ver = te ? te.getVersion() : 0;
    const key = `${block.id}|v${ver}`;
    if (swatchCache.has(key)) {
      const url = swatchCache.get(key);
      return url ? `background-color:${block.hex};background-image:url('${url}');` : `background:${block.hex};`;
    }
    const tile = getBlockTile(block);
    if (tile) {
      try {
        const url = tile.toDataURL();
        if (swatchCache.size > 260) swatchCache.clear();
        swatchCache.set(key, url);
        return `background-color:${block.hex};background-image:url('${url}');`;
      } catch (_) {}
    }
    return `background:${block.hex};`;
  }

  function drawBlockOnCtx(ctx, block, x, y, size) {
    const tile = getBlockTile(block);
    if (tile) {
      ctx.drawImage(tile, x, y, size, size);
      return;
    }
    ctx.fillStyle = block.hex;
    ctx.fillRect(x, y, size, size);
    const [r, g, b] = block.rgb;
    ctx.fillStyle = rgbToHex(r * 0.9, g * 0.9, b * 0.9);
    const sub = Math.max(2, Math.floor(size / 4));
    for (let py = 0; py < size; py += sub) {
      for (let px = 0; px < size; px += sub) {
        if (((px + py) / sub) % 2 === 0) ctx.fillRect(x + px, y + py, sub, sub);
      }
    }
  }

  function getFilteredBlocks(searchStr = state.search, cat = state.cat, stairsOnly = state.filterStairs, noGrav = state.filterNoGravity) {
    const q = String(searchStr || "").trim().toLowerCase();
    return BLOCKS.filter((b) => {
      if (cat !== "all" && b.cat !== cat) return false;
      if (stairsOnly && !b.stairs) return false;
      if (noGrav && b.gravity) return false;
      if (!q) return true;
      return b.name.toLowerCase().includes(q) || b.shortId.includes(q) || b.hex.toLowerCase().includes(q);
    });
  }

  function computeMatches(base) {
    const pool = BLOCKS.filter((b) => b.id !== base.id && (!state.filterNoGravity || !b.gravity) && (!state.filterStairs || b.stairs));

    const similar = pool
      .map((b) => ({ b, d: labDist(base.lab, b.lab) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 6)
      .map((x) => x.b);

    const lighter = pool
      .filter((b) => b.lab[0] > base.lab[0] + 6)
      .map((b) => {
        const dChroma = Math.hypot(b.lab[1] - base.lab[1], b.lab[2] - base.lab[2]);
        const dL = Math.abs((b.lab[0] - base.lab[0]) - 18);
        return { b, score: dChroma * 1.4 + dL * 0.8 };
      })
      .sort((a, b) => a.score - b.score)
      .slice(0, 6)
      .map((x) => x.b);

    const darker = pool
      .filter((b) => b.lab[0] < base.lab[0] - 6)
      .map((b) => {
        const dChroma = Math.hypot(b.lab[1] - base.lab[1], b.lab[2] - base.lab[2]);
        const dL = Math.abs((base.lab[0] - b.lab[0]) - 20);
        return { b, score: dChroma * 1.4 + dL * 0.8 };
      })
      .sort((a, b) => a.score - b.score)
      .slice(0, 6)
      .map((x) => x.b);

    const isNeutral = base.hsl[1] < 16;
    const contrast = pool
      .map((b) => {
        if (isNeutral) {
          const lDiff = Math.abs(base.lab[0] - b.lab[0]);
          const satBonus = (b.hsl[1] > 18 && b.hsl[1] < 65) ? -14 : 0;
          const archBonus = (b.cat === "wood" || b.cat === "brick" || b.cat === "terracotta" || b.cat === "metal") ? -10 : 0;
          return { b, score: Math.abs(lDiff - 38) + satBonus + archBonus };
        }
        let dh = Math.abs(b.hsl[0] - ((base.hsl[0] + 180) % 360));
        if (dh > 180) dh = 360 - dh;
        const lDiff = Math.abs(base.lab[0] - b.lab[0]);
        return { b, score: dh * 0.7 + Math.abs(lDiff - 25) * 0.7 - Math.min(25, b.hsl[1] * 0.35) };
      })
      .sort((a, b) => a.score - b.score)
      .slice(0, 6)
      .map((x) => x.b);

    return { similar, lighter, darker, contrast };
  }

  function computeGradientList() {
    const startB = BLOCK_MAP.get(state.gradStart) || BLOCKS[0];
    const endB = BLOCK_MAP.get(state.gradEnd) || BLOCKS[BLOCKS.length - 1];
    const midB = state.gradUseMid ? (BLOCK_MAP.get(state.gradMid) || startB) : null;
    const steps = Math.max(3, Math.min(14, Number(state.gradSteps) || 7));

    const pool = BLOCKS.filter((b) => {
      if (state.gradNoGravity && b.gravity) return false;
      if (state.gradSmoothOnly && !b.smooth) return false;
      return true;
    });

    const result = [];
    const used = new Set([startB.id, endB.id]);
    if (midB) used.add(midB.id);

    for (let i = 0; i < steps; i++) {
      if (state.gradOverrides[i] && BLOCK_MAP.has(state.gradOverrides[i])) {
        result.push(BLOCK_MAP.get(state.gradOverrides[i]));
        continue;
      }
      if (i === 0) { result.push(startB); continue; }
      if (i === steps - 1) { result.push(endB); continue; }
      if (midB && i === Math.floor((steps - 1) / 2)) { result.push(midB); continue; }

      const t = i / (steps - 1);
      let targetLab;
      if (midB) {
        const midIdx = Math.floor((steps - 1) / 2);
        if (i < midIdx) {
          const lt = i / midIdx;
          targetLab = [0, 1, 2].map((k) => startB.lab[k] + (midB.lab[k] - startB.lab[k]) * lt);
        } else {
          const lt = (i - midIdx) / (steps - 1 - midIdx);
          targetLab = [0, 1, 2].map((k) => midB.lab[k] + (endB.lab[k] - midB.lab[k]) * lt);
        }
      } else {
        targetLab = [0, 1, 2].map((k) => startB.lab[k] + (endB.lab[k] - startB.lab[k]) * t);
      }

      let best = startB, bestScore = Infinity;
      const candidates = pool.length ? pool : BLOCKS;
      for (const b of candidates) {
        const d = labDist(targetLab, b.lab);
        const dupPenalty = used.has(b.id) ? 7.5 : 0;
        const score = d + dupPenalty;
        if (score < bestScore) { bestScore = score; best = b; }
      }
      used.add(best.id);
      result.push(best);
    }
    return result;
  }

  function hash2D(x, y, seed) {
    let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  // ---- Сериализация, ссылки и сохранённые палитры (Облако + localStorage) ----
  function serializeCurrentWall() {
    if (state.wallMode === "mix") {
      return {
        mode: "mix",
        payload: {
          items: state.mixItems.map((it) => ({ id: it.id, weight: Number(it.weight) || 10 })),
          noise: state.noise,
          wallW: state.wallW,
          wallH: state.wallH,
          preview: state.mixItems.slice(0, 5).map((it) => it.id)
        }
      };
    }
    const list = computeGradientList();
    const preview = [list[0], list[Math.floor(list.length * 0.25)], list[Math.floor(list.length * 0.5)], list[Math.floor(list.length * 0.75)], list[list.length - 1]]
      .filter(Boolean)
      .map((b) => b.id);
    return {
      mode: "gradient",
      payload: {
        start: state.gradStart,
        mid: state.gradMid,
        useMid: state.gradUseMid,
        end: state.gradEnd,
        steps: state.gradSteps,
        dir: state.gradDir,
        noGravity: state.gradNoGravity,
        smoothOnly: state.gradSmoothOnly,
        overrides: { ...state.gradOverrides },
        noise: state.noise,
        wallW: state.wallW,
        wallH: state.wallH,
        preview
      }
    };
  }

  function applyWallPayload(mode, payload) {
    if (!payload || typeof payload !== "object") return;
    if (mode === "mix" && Array.isArray(payload.items) && payload.items.length) {
      state.wallMode = "mix";
      const clean = payload.items.filter((x) => x && BLOCK_MAP.has(x.id)).map((x) => ({
        id: x.id,
        weight: Math.max(1, Math.min(100, Number(x.weight) || 20))
      }));
      if (clean.length) state.mixItems = clean;
    } else {
      state.wallMode = "gradient";
      if (BLOCK_MAP.has(payload.start)) state.gradStart = payload.start;
      if (BLOCK_MAP.has(payload.mid)) state.gradMid = payload.mid;
      state.gradUseMid = Boolean(payload.useMid);
      if (BLOCK_MAP.has(payload.end)) state.gradEnd = payload.end;
      state.gradSteps = Math.max(3, Math.min(14, Number(payload.steps) || 7));
      state.gradDir = payload.dir === "horizontal" ? "horizontal" : "vertical";
      state.gradNoGravity = Boolean(payload.noGravity);
      state.gradSmoothOnly = Boolean(payload.smoothOnly);
      state.gradOverrides = payload.overrides && typeof payload.overrides === "object" ? { ...payload.overrides } : {};
    }
    if (typeof payload.noise === "number") state.noise = Math.max(0, Math.min(100, payload.noise));
    if (typeof payload.wallW === "number" && typeof payload.wallH === "number") {
      state.wallW = payload.wallW;
      state.wallH = payload.wallH;
      const optVal = `${state.wallW}x${state.wallH}`;
      if (els.gradWallSize && [...els.gradWallSize.options].some((o) => o.value === optVal)) {
        els.gradWallSize.value = optVal;
      }
    }
    if (els.gradNoGravity) els.gradNoGravity.checked = state.gradNoGravity;
    if (els.gradSmoothOnly) els.gradSmoothOnly.checked = state.gradSmoothOnly;
  }

  function readLocalPalettes() {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalPalettes(arr) {
    try { localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(arr)); }
    catch (_) {}
  }

  function getSavedPreviewIds(item) {
    const p = item?.payload || {};
    if (Array.isArray(p.preview) && p.preview.length) return p.preview.slice(0, 5);
    if (item.mode === "mix" && Array.isArray(p.items)) return p.items.slice(0, 5).map((x) => x.id);
    return [p.start, p.mid, p.end].filter(Boolean).slice(0, 5);
  }

  async function refreshSavedPalettes() {
    const ae = authEngine();
    const user = ae?.getUser?.();
    if (user && ae?.loadPalettes) {
      state.savedSource = "cloud";
      state.savedLoading = true;
      renderSavedPalettes();
      const { palettes, error } = await ae.loadPalettes();
      state.savedLoading = false;
      if (error) {
        showToast("Не удалось загрузить палитры из облака: " + error.message);
        state.savedList = [];
      } else {
        state.savedList = palettes || [];
      }
    } else {
      state.savedSource = "local";
      state.savedLoading = false;
      state.savedList = readLocalPalettes();
    }
    renderSavedPalettes();
  }

  function renderSavedPalettes() {
    if (!els.savedPalettesGrid) return;
    const isCloud = state.savedSource === "cloud";
    const localCount = readLocalPalettes().length;

    if (els.savedStorageBadge) {
      els.savedStorageBadge.textContent = isCloud ? "Облако · Аккаунт" : "Локально · Браузер";
      els.savedStorageBadge.classList.toggle("is-cloud", isCloud);
    }
    if (els.savedLoginHintBtn) els.savedLoginHintBtn.hidden = isCloud;
    if (els.migrateLocalBtn) {
      els.migrateLocalBtn.hidden = !(isCloud && localCount > 0);
      els.migrateLocalBtn.textContent = `Перенести локальные (${localCount}) в облако`;
    }

    if (state.savedLoading) {
      els.savedPalettesGrid.innerHTML = `<p class="saved-empty">Загружаем твои палитры из облака…</p>`;
      return;
    }

    if (!state.savedList.length) {
      els.savedPalettesGrid.innerHTML = `
        <p class="saved-empty">
          ${isCloud
            ? "В твоём аккаунте пока нет сохранённых палитр. Настрой градиент или микс выше, введи название и нажми «Сохранить палитру»."
            : "Сохранённых палитр пока нет. Можно сохранять прямо в браузер или войти в аккаунт для синхронизации между устройствами."}
        </p>
      `;
      return;
    }

    els.savedPalettesGrid.innerHTML = state.savedList.map((item, idx) => {
      const ids = getSavedPreviewIds(item);
      const sw = ids.map((id) => {
        const b = BLOCK_MAP.get(id);
        return `<span style="${escapeHtml(getSwatchStyle(b))}" title="${escapeHtml(b?.name || id)}"></span>`;
      }).join("");
      const modeLabel = item.mode === "mix" ? "Микс" : "Градиент";
      const dt = item.created_at ? new Date(item.created_at).toLocaleDateString("ru-RU") : "";
      return `
        <div class="saved-card" data-saved-load="${idx}" role="button" tabindex="0" title="Нажми, чтобы загрузить в стену">
          <div class="saved-card__top">
            <span class="saved-card__mode">${modeLabel}${dt ? " · " + dt : ""}</span>
            <button type="button" class="saved-card__del" data-saved-del="${escapeHtml(item.id)}" title="Удалить палитру">×</button>
          </div>
          <div class="preset-card__swatches">${sw}</div>
          <h4 class="saved-card__title">${escapeHtml(item.title || "Без названия")}</h4>
        </div>
      `;
    }).join("");
  }

  async function saveCurrentPalette() {
    const rawTitle = (els.savePaletteTitle?.value || "").trim();
    const { mode, payload } = serializeCurrentWall();
    const defaultTitle = mode === "mix"
      ? `Микс (${(BLOCK_MAP.get(state.mixItems[0]?.id)?.name || "блоки")})`
      : `${BLOCK_MAP.get(state.gradStart)?.name || ""} → ${BLOCK_MAP.get(state.gradEnd)?.name || ""}`;
    const title = (rawTitle || defaultTitle).slice(0, 60);

    const ae = authEngine();
    if (ae?.getUser?.() && ae?.savePalette) {
      els.savePaletteBtn.disabled = true;
      const { palette, error } = await ae.savePalette(title, mode, payload);
      els.savePaletteBtn.disabled = false;
      if (error) {
        showToast("Ошибка сохранения: " + error.message);
        return;
      }
      if (palette) state.savedList.unshift(palette);
      if (els.savePaletteTitle) els.savePaletteTitle.value = "";
      renderSavedPalettes();
      showToast(`Палитра «${title}» сохранена в аккаунт!`);
      return;
    }

    const local = readLocalPalettes();
    const entry = {
      id: "loc_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      title,
      mode,
      payload,
      created_at: new Date().toISOString()
    };
    local.unshift(entry);
    writeLocalPalettes(local);
    state.savedList = local;
    if (els.savePaletteTitle) els.savePaletteTitle.value = "";
    renderSavedPalettes();
    showToast(`Палитра «${title}» сохранена в браузер!`);
  }

  async function deleteSavedPalette(id) {
    const ae = authEngine();
    if (state.savedSource === "cloud" && ae?.getUser?.() && ae?.deletePalette) {
      const { error } = await ae.deletePalette(id);
      if (error) { showToast("Не удалось удалить: " + error.message); return; }
      state.savedList = state.savedList.filter((x) => String(x.id) !== String(id));
      renderSavedPalettes();
      showToast("Палитра удалена из аккаунта.");
      return;
    }
    const local = readLocalPalettes().filter((x) => String(x.id) !== String(id));
    writeLocalPalettes(local);
    state.savedList = local;
    renderSavedPalettes();
    showToast("Палитра удалена.");
  }

  async function migrateLocalToCloud() {
    const ae = authEngine();
    if (!ae?.getUser?.() || !ae?.savePalette) return;
    const local = readLocalPalettes();
    if (!local.length) return;
    els.migrateLocalBtn.disabled = true;
    let ok = 0;
    for (const item of local) {
      const { error } = await ae.savePalette(item.title, item.mode, item.payload);
      if (!error) ok++;
    }
    els.migrateLocalBtn.disabled = false;
    if (ok > 0) {
      writeLocalPalettes([]);
      await refreshSavedPalettes();
      showToast(`Перенесено в облако: ${ok} из ${local.length}.`);
    } else {
      showToast("Не удалось перенести палитры в облако.");
    }
  }

  function encodeSharePayload(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeSharePayload(str) {
    const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function tryLoadFromShareUrl() {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("p");
    if (!raw) return false;
    try {
      const data = decodeSharePayload(raw);
      if (data && (data.mode === "mix" || data.mode === "gradient") && data.payload) {
        applyWallPayload(data.mode, data.payload);
        switchTab("gradient");
        showToast("Загружена палитра по ссылке!");
        return true;
      }
    } catch (_) {}
    return false;
  }

  function renderCatPills() {
    els.blockCatPills.innerHTML = CATEGORIES.map((c) => `
      <button type="button" class="mini-pill ${state.cat === c.id ? "is-active" : ""}" data-cat-id="${c.id}">${escapeHtml(c.label)}</button>
    `).join("");
  }

  function renderBlockCatalog() {
    const list = getFilteredBlocks();
    els.catalogCount.textContent = `${list.length} бл.`;
    els.blockGrid.innerHTML = list.map((b) => `
      <button type="button" class="block-tile ${b.id === state.selectedId ? "is-selected" : ""}" data-pick-block="${escapeHtml(b.id)}" title="${escapeHtml(b.name)} (${escapeHtml(b.shortId)})">
        <span class="block-tile__img" style="${escapeHtml(getSwatchStyle(b))}"></span>
      </button>
    `).join("");
  }

  function renderMatchList(container, list) {
    if (!list.length) {
      container.innerHTML = `<span class="tool-card__meta">Нет подходящих блоков под текущие фильтры.</span>`;
      return;
    }
    container.innerHTML = list.map((b) => `
      <button type="button" class="match-item" data-pick-block="${escapeHtml(b.id)}" title="Выбрать ${escapeHtml(b.name)}">
        <span class="match-item__swatch" style="${escapeHtml(getSwatchStyle(b))}"></span>
        <span class="match-item__meta">
          <span class="match-item__name">${escapeHtml(b.name)}</span>
          <span class="match-item__sub">${escapeHtml(b.shortId)} · ${b.hex}</span>
        </span>
      </button>
    `).join("");
  }

  function renderMatchView() {
    const base = BLOCK_MAP.get(state.selectedId) || BLOCKS[0];
    const matches = computeMatches(base);

    els.matchSelectedCard.innerHTML = `
      <span class="selected-block-hero__swatch" style="${escapeHtml(getSwatchStyle(base))}"></span>
      <div class="selected-block-hero__info">
        <h2 class="selected-block-hero__name">${escapeHtml(base.name)}</h2>
        <div class="selected-block-hero__id">
          <span>${escapeHtml(base.id)}</span>
          <span>HEX: ${base.hex}</span>
        </div>
        <div class="family-badges">
          <span class="family-badge ${base.stairs ? "is-yes" : ""}">${base.stairs ? "✓ Ступени и плиты" : "× Нет ступеней"}</span>
          <span class="family-badge ${base.walls ? "is-yes" : ""}">${base.walls ? "✓ Ограда / забор" : "× Нет ограды"}</span>
          <span class="family-badge ${!base.gravity ? "is-yes" : ""}">${base.gravity ? "! Сыпучий блок" : "✓ Не осыпается"}</span>
        </div>
      </div>
      <div class="selected-block-hero__actions">
        <button type="button" class="btn btn--small btn--primary" id="useAsGradStartBtn">В градиент (верх)</button>
        <button type="button" class="btn btn--small btn--ghost" id="useAsGradEndBtn">В градиент (низ)</button>
      </div>
    `;

    document.getElementById("useAsGradStartBtn")?.addEventListener("click", () => {
      state.wallMode = "gradient";
      state.gradStart = base.id;
      state.gradOverrides = {};
      switchTab("gradient");
      renderWallTab();
    });

    document.getElementById("useAsGradEndBtn")?.addEventListener("click", () => {
      state.wallMode = "gradient";
      state.gradEnd = base.id;
      state.gradOverrides = {};
      switchTab("gradient");
      renderWallTab();
    });

    renderMatchList(els.matchSimilarList, matches.similar);
    renderMatchList(els.matchLighterList, matches.lighter);
    renderMatchList(els.matchDarkerList, matches.darker);
    renderMatchList(els.matchContrastList, matches.contrast);
  }

  function renderPresets() {
    els.presetsGrid.innerHTML = PRESETS.map((p, idx) => {
      const sampleIds = p.mode === "mix"
        ? p.blocks.map((x) => x.id)
        : [p.start, p.mid, p.end].filter(Boolean);
      const sw = sampleIds.slice(0, 5).map((id) => {
        const b = BLOCK_MAP.get(id);
        return `<span style="${escapeHtml(getSwatchStyle(b))}" title="${escapeHtml(b?.name || id)}"></span>`;
      }).join("");
      return `
        <button type="button" class="preset-card" data-preset-idx="${idx}">
          <div class="preset-card__swatches">${sw}</div>
          <h3 class="preset-card__title">${escapeHtml(p.title)}</h3>
          <p class="preset-card__desc">${escapeHtml(p.desc)}</p>
        </button>
      `;
    }).join("");
  }

  function renderMixControls() {
    const totalW = state.mixItems.reduce((s, it) => s + Math.max(1, it.weight), 0) || 1;
    els.mixWeightsList.innerHTML = state.mixItems.map((it, idx) => {
      const b = BLOCK_MAP.get(it.id) || BLOCKS[0];
      const pct = Math.round((Math.max(1, it.weight) / totalW) * 100);
      return `
        <div class="mix-weight-row">
          <button type="button" class="mix-weight-row__swatch" data-mix-replace="${idx}" style="${escapeHtml(getSwatchStyle(b))}" title="Заменить блок"></button>
          <div class="mix-weight-row__ctrl">
            <span class="mix-weight-row__name">${escapeHtml(b.name)}</span>
            <input type="range" min="1" max="100" value="${it.weight}" data-mix-weight="${idx}" />
          </div>
          <span class="mix-weight-row__pct">${pct}%</span>
          <button type="button" class="mix-weight-row__del" data-mix-del="${idx}" title="Убрать блок" ${state.mixItems.length <= 1 ? "disabled" : ""}>×</button>
        </div>
      `;
    }).join("");
  }

  function renderWallTab() {
    const isGrad = state.wallMode === "gradient";
    document.querySelectorAll("[data-wall-mode]").forEach((b) => b.classList.toggle("is-active", b.dataset.wallMode === state.wallMode));
    els.gradOnlyControls.hidden = !isGrad;
    els.mixOnlyControls.hidden = isGrad;

    const bStart = BLOCK_MAP.get(state.gradStart) || BLOCKS[0];
    const bMid = BLOCK_MAP.get(state.gradMid) || BLOCKS[4];
    const bEnd = BLOCK_MAP.get(state.gradEnd) || BLOCKS[15];
    els.gradStartSwatch.style.cssText = getSwatchStyle(bStart);
    els.gradStartName.textContent = bStart.name;
    els.gradMidSwatch.style.cssText = getSwatchStyle(bMid);
    els.gradMidName.textContent = bMid.name;
    els.gradEndSwatch.style.cssText = getSwatchStyle(bEnd);
    els.gradEndName.textContent = bEnd.name;
    els.gradMidBtn.hidden = !state.gradUseMid;
    els.gradUseMid.checked = state.gradUseMid;
    els.gradSteps.value = String(state.gradSteps);
    els.gradStepsVal.textContent = String(state.gradSteps);
    els.gradNoise.value = String(state.noise);
    els.gradNoiseVal.textContent = `${state.noise}%`;

    document.querySelectorAll("[data-grad-dir]").forEach((b) => b.classList.toggle("is-active", b.dataset.gradDir === state.gradDir));

    if (!isGrad) renderMixControls();

    const activeList = isGrad ? computeGradientList() : state.mixItems.map((x) => BLOCK_MAP.get(x.id) || BLOCKS[0]);
    els.wallStageTitle.textContent = isGrad
      ? "Полоса перехода (нажми на блок, чтобы заменить)"
      : "Состав микса стены (нажми на блок, чтобы заменить)";

    els.gradStrip.innerHTML = activeList.map((b, idx) => `
      <button type="button" class="grad-slot" data-strip-idx="${idx}" title="${escapeHtml(b.name)} — нажми для замены">
        <span class="grad-slot__swatch" style="${escapeHtml(getSwatchStyle(b))}"></span>
        <span class="grad-slot__name">${escapeHtml(b.name)}</span>
      </button>
    `).join("");

    const W = state.wallW, H = state.wallH;
    const tilePx = W >= 32 ? 22 : W >= 24 ? 28 : 32;
    const canvas = els.wallPreviewCanvas;
    canvas.width = W * tilePx;
    canvas.height = H * tilePx;
    const g = canvas.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, canvas.width, canvas.height);

    const counts = new Map();
    const mixTotal = state.mixItems.reduce((s, it) => s + Math.max(1, it.weight), 0) || 1;
    const noiseAmp = (state.noise / 100) * 0.38;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let block;
        const rnd = hash2D(x, y, state.seed);
        if (isGrad) {
          const baseT = state.gradDir === "vertical"
            ? (H > 1 ? y / (H - 1) : 0)
            : (W > 1 ? x / (W - 1) : 0);
          const cl = hash2D(Math.floor(x / 2), Math.floor(y / 2), state.seed + 77);
          const jitter = ((rnd * 0.65 + cl * 0.35) - 0.5) * 2 * noiseAmp;
          const t = Math.max(0, Math.min(1, baseT + jitter));
          const idx = Math.min(activeList.length - 1, Math.floor(t * activeList.length));
          block = activeList[idx];
        } else {
          const cl = hash2D(Math.floor(x / 2), Math.floor(y / 2), state.seed + 31);
          const mixR = state.noise > 50 ? rnd : (rnd * 0.72 + cl * 0.28);
          let acc = 0, pick = state.mixItems[0].id;
          for (const it of state.mixItems) {
            acc += Math.max(1, it.weight) / mixTotal;
            if (mixR <= acc) { pick = it.id; break; }
          }
          block = BLOCK_MAP.get(pick) || BLOCKS[0];
        }
        drawBlockOnCtx(g, block, x * tilePx, y * tilePx, tilePx);
        counts.set(block.id, (counts.get(block.id) || 0) + 1);
      }
    }

    if (state.showGrid) {
      g.strokeStyle = "rgba(0, 0, 0, 0.24)";
      g.lineWidth = 1;
      g.beginPath();
      for (let x = 1; x < W; x++) { const px = x * tilePx + 0.5; g.moveTo(px, 0); g.lineTo(px, canvas.height); }
      for (let y = 1; y < H; y++) { const py = y * tilePx + 0.5; g.moveTo(0, py); g.lineTo(canvas.width, py); }
      g.stroke();
    }

    els.wallBlocksMeta.textContent = `${W}×${H} · ${W * H} бл.`;

    let weParts = [];
    if (isGrad) {
      const total = W * H;
      weParts = [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([id, qty]) => `${Math.max(1, Math.round((qty / total) * 100))}%${id.replace(/^minecraft:/, "")}`);
    } else {
      weParts = state.mixItems.map((it) => `${Math.max(1, Math.round((Math.max(1, it.weight) / mixTotal) * 100))}%${it.id.replace(/^minecraft:/, "")}`);
    }
    els.weCommandOutput.textContent = `//set ${weParts.join(",")}`;
  }

  function renderColorPickerResults(hex) {
    const norm = /^#[0-9a-f]{6}$/i.test(hex) ? hex.toUpperCase() : "#8C8F92";
    state.pickerHex = norm;
    els.colorPickerInput.value = norm;
    els.hexInput.value = norm;
    els.pickerHexMeta.textContent = norm;

    const rgb = hexToRgb(norm);
    const lab = rgbToLab(rgb[0], rgb[1], rgb[2]);
    const top = BLOCKS
      .map((b) => ({ b, d: labDist(lab, b.lab) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 8);

    els.pickerResults.innerHTML = top.map(({ b, d }) => {
      const matchPct = Math.max(0, Math.min(100, Math.round(100 - d * 1.15)));
      return `
        <div class="picker-result-row">
          <span class="picker-result-row__swatch" style="${escapeHtml(getSwatchStyle(b))}"></span>
          <div class="match-item__meta">
            <span class="match-item__name">${escapeHtml(b.name)}</span>
            <span class="match-item__sub">${escapeHtml(b.shortId)} · ${b.hex} · совпадение ~${matchPct}%</span>
          </div>
          <div class="picker-result-row__actions">
            <button type="button" class="btn btn--small btn--primary" data-jump-match="${escapeHtml(b.id)}">Сочетания</button>
            <button type="button" class="btn btn--small btn--ghost" data-jump-grad="${escapeHtml(b.id)}">В градиент</button>
          </div>
        </div>
      `;
    }).join("");
  }

  function handlePhotoFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      showToast("Выберите изображение (.png, .jpg, .webp).");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const maxW = 520, maxH = 360;
      const k = Math.min(1, maxW / img.width, maxH / img.height);
      const cw = Math.max(1, Math.round(img.width * k));
      const ch = Math.max(1, Math.round(img.height * k));
      els.photoCanvas.width = cw;
      els.photoCanvas.height = ch;
      const g = els.photoCanvas.getContext("2d", { willReadFrequently: true });
      g.drawImage(img, 0, 0, cw, ch);
      els.photoCanvasWrap.hidden = false;
      URL.revokeObjectURL(url);
      showToast("Фото загружено! Кликните пипеткой по нужному месту.");
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast("Не удалось открыть изображение.");
    };
    img.src = url;
  }

  function openBlockModal(title, target) {
    state.modalTarget = target;
    state.modalSearch = "";
    els.bpModalTitle.textContent = title;
    els.bpModalSearch.value = "";
    renderBlockModalGrid();
    els.blockPickerModal.hidden = false;
    els.bpModalSearch.focus();
  }

  function closeBlockModal() {
    els.blockPickerModal.hidden = true;
    state.modalTarget = null;
  }

  function renderBlockModalGrid() {
    const list = getFilteredBlocks(state.modalSearch, "all", false, false);
    els.bpModalGrid.innerHTML = list.map((b) => `
      <button type="button" class="block-tile" data-modal-pick="${escapeHtml(b.id)}" title="${escapeHtml(b.name)} (${escapeHtml(b.shortId)})">
        <span class="block-tile__img" style="${escapeHtml(getSwatchStyle(b))}"></span>
      </button>
    `).join("");
  }

  function applyModalPick(blockId) {
    const t = state.modalTarget;
    if (!t || !BLOCK_MAP.has(blockId)) return;
    if (t.type === "start") { state.gradStart = blockId; state.gradOverrides = {}; }
    else if (t.type === "mid") { state.gradMid = blockId; state.gradOverrides = {}; }
    else if (t.type === "end") { state.gradEnd = blockId; state.gradOverrides = {}; }
    else if (t.type === "gradSlot") { state.gradOverrides[t.idx] = blockId; }
    else if (t.type === "mixAdd") { state.mixItems.push({ id: blockId, weight: 20 }); }
    else if (t.type === "mixReplace") { if (state.mixItems[t.idx]) state.mixItems[t.idx].id = blockId; }
    closeBlockModal();
    renderWallTab();
  }

  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll("[data-ptab]").forEach((b) => b.classList.toggle("is-active", b.dataset.ptab === tab));
    els.paneMatch.hidden = tab !== "match";
    els.paneGradient.hidden = tab !== "gradient";
    els.panePicker.hidden = tab !== "picker";
    if (tab === "gradient") renderWallTab();
  }

  function updatePackStatus() {
    const te = texEngine();
    if (!te || !els.toolPackStatus) return;
    const st = te.getStatus();
    els.toolPackStatus.textContent = st.mode === "custom" ? `Пак: ${st.packName} (${st.customCount})` : "Текстуры: Ваниль";
    els.toolPackResetBtn.hidden = st.mode !== "custom";
  }

  function renderAll() {
    renderCatPills();
    renderBlockCatalog();
    renderMatchView();
    renderPresets();
    renderWallTab();
    renderSavedPalettes();
    renderColorPickerResults(state.pickerHex);
  }

  function bindEvents() {
    document.querySelectorAll("[data-ptab]").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.ptab)));

    els.toolPackInput?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const te = texEngine();
      if (!te?.loadResourcePackZip) { showToast("Движок текстур не загружен."); return; }
      showToast(`Загружаем пак «${file.name}»…`, 0);
      try {
        const res = await te.loadResourcePackZip(file);
        swatchCache.clear();
        resyncColorsFromPack();
        updatePackStatus();
        renderAll();
        showToast(`Подключён пак «${res.packName}» (${res.count} текстур)!`);
      } catch (err) {
        showToast(err.message || "Ошибка чтения ZIP-пака.");
      }
    });

    els.toolPackResetBtn?.addEventListener("click", async () => {
      const te = texEngine();
      if (te?.clearResourcePack) {
        await te.clearResourcePack();
        swatchCache.clear();
        resyncColorsFromPack();
        updatePackStatus();
        renderAll();
        showToast("Возвращены ванильные текстуры.");
      }
    });

    els.blockSearch.addEventListener("input", (e) => { state.search = e.target.value; renderBlockCatalog(); });
    els.blockCatPills.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat-id]");
      if (!btn) return;
      state.cat = btn.dataset.catId;
      renderCatPills();
      renderBlockCatalog();
    });
    els.filterHasStairs.addEventListener("change", (e) => { state.filterStairs = e.target.checked; renderBlockCatalog(); renderMatchView(); });
    els.filterNoGravity.addEventListener("change", (e) => { state.filterNoGravity = e.target.checked; renderBlockCatalog(); renderMatchView(); });

    const onPickBlock = (e) => {
      const btn = e.target.closest("[data-pick-block]");
      if (!btn) return;
      state.selectedId = btn.dataset.pickBlock;
      renderBlockCatalog();
      renderMatchView();
    };
    els.blockGrid.addEventListener("click", onPickBlock);
    els.paneMatch.addEventListener("click", (e) => {
      if (e.target.closest("#blockGrid")) return;
      onPickBlock(e);
    });

    els.sendSimilarToWallBtn.addEventListener("click", () => {
      const base = BLOCK_MAP.get(state.selectedId) || BLOCKS[0];
      const sim = computeMatches(base).similar.slice(0, 3);
      state.wallMode = "mix";
      state.mixItems = [
        { id: base.id, weight: 45 },
        ...sim.map((b, i) => ({ id: b.id, weight: i === 0 ? 25 : 15 }))
      ];
      switchTab("gradient");
      renderWallTab();
    });

    els.presetsGrid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-preset-idx]");
      if (!card) return;
      const p = PRESETS[Number(card.dataset.presetIdx)];
      if (!p) return;
      state.wallMode = p.mode;
      if (p.mode === "mix") {
        state.mixItems = p.blocks.map((x) => ({ ...x }));
      } else {
        state.gradStart = p.start;
        state.gradMid = p.mid || p.start;
        state.gradUseMid = Boolean(p.mid);
        state.gradEnd = p.end;
        state.gradSteps = p.steps || 7;
        state.gradOverrides = {};
      }
      switchTab("gradient");
      renderWallTab();
      showToast(`Загружена палитра «${p.title}»`);
    });

    document.querySelectorAll("[data-wall-mode]").forEach((b) => b.addEventListener("click", () => {
      state.wallMode = b.dataset.wallMode;
      renderWallTab();
    }));
    document.querySelectorAll("[data-grad-dir]").forEach((b) => b.addEventListener("click", () => {
      state.gradDir = b.dataset.gradDir;
      renderWallTab();
    }));

    els.gradStartBtn.addEventListener("click", () => openBlockModal("Выбери начальный блок", { type: "start" }));
    els.gradMidBtn.addEventListener("click", () => openBlockModal("Выбери центральный блок", { type: "mid" }));
    els.gradEndBtn.addEventListener("click", () => openBlockModal("Выбери конечный блок", { type: "end" }));
    els.gradSwapBtn.addEventListener("click", () => {
      const tmp = state.gradStart;
      state.gradStart = state.gradEnd;
      state.gradEnd = tmp;
      state.gradOverrides = {};
      renderWallTab();
    });
    els.gradUseMid.addEventListener("change", (e) => { state.gradUseMid = e.target.checked; state.gradOverrides = {}; renderWallTab(); });
    els.gradSteps.addEventListener("input", (e) => { state.gradSteps = Number(e.target.value); state.gradOverrides = {}; renderWallTab(); });
    els.gradNoGravity.addEventListener("change", (e) => { state.gradNoGravity = e.target.checked; state.gradOverrides = {}; renderWallTab(); });
    els.gradSmoothOnly.addEventListener("change", (e) => { state.gradSmoothOnly = e.target.checked; state.gradOverrides = {}; renderWallTab(); });
    els.gradNoise.addEventListener("input", (e) => { state.noise = Number(e.target.value); renderWallTab(); });
    els.gradWallSize.addEventListener("change", (e) => {
      const [w, h] = e.target.value.split("x").map(Number);
      state.wallW = w || 16; state.wallH = h || 16;
      renderWallTab();
    });
    els.gradShowGrid.addEventListener("change", (e) => { state.showGrid = e.target.checked; renderWallTab(); });
    els.gradReseedBtn.addEventListener("click", () => { state.seed = Math.floor(Math.random() * 100000); renderWallTab(); });

    els.gradRandomBtn.addEventListener("click", () => {
      const a = BLOCKS[Math.floor(Math.random() * BLOCKS.length)];
      let b = BLOCKS[Math.floor(Math.random() * BLOCKS.length)];
      for (let i = 0; i < 12 && labDist(a.lab, b.lab) < 28; i++) {
        b = BLOCKS[Math.floor(Math.random() * BLOCKS.length)];
      }
      state.wallMode = "gradient";
      state.gradStart = a.id;
      state.gradEnd = b.id;
      state.gradUseMid = false;
      state.gradOverrides = {};
      state.seed = Math.floor(Math.random() * 100000);
      renderWallTab();
    });

    els.gradStrip.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-strip-idx]");
      if (!btn) return;
      const idx = Number(btn.dataset.stripIdx);
      if (state.wallMode === "gradient") openBlockModal(`Заменить блок #${idx + 1}`, { type: "gradSlot", idx });
      else openBlockModal("Заменить блок в миксе", { type: "mixReplace", idx });
    });

    els.mixAddBlockBtn.addEventListener("click", () => openBlockModal("Добавить блок в микс", { type: "mixAdd" }));
    els.mixWeightsList.addEventListener("input", (e) => {
      const r = e.target.closest("[data-mix-weight]");
      if (!r) return;
      const idx = Number(r.dataset.mixWeight);
      if (state.mixItems[idx]) state.mixItems[idx].weight = Number(r.value);
      renderWallTab();
    });
    els.mixWeightsList.addEventListener("click", (e) => {
      const del = e.target.closest("[data-mix-del]");
      if (del && state.mixItems.length > 1) {
        state.mixItems.splice(Number(del.dataset.mixDel), 1);
        renderWallTab();
        return;
      }
      const rep = e.target.closest("[data-mix-replace]");
      if (rep) openBlockModal("Заменить блок в миксе", { type: "mixReplace", idx: Number(rep.dataset.mixReplace) });
    });

    els.savePaletteBtn?.addEventListener("click", saveCurrentPalette);
    els.savePaletteTitle?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); saveCurrentPalette(); }
    });
    els.sharePaletteUrlBtn?.addEventListener("click", async () => {
      try {
        const encoded = encodeSharePayload(serializeCurrentWall());
        const url = `${window.location.origin}${window.location.pathname}?p=${encoded}`;
        await navigator.clipboard.writeText(url);
        showToast("Ссылка на палитру скопирована!");
      } catch (_) {
        showToast("Не удалось скопировать ссылку.");
      }
    });

    els.savedLoginHintBtn?.addEventListener("click", () => authEngine()?.openAuthModal?.("signin"));
    els.migrateLocalBtn?.addEventListener("click", migrateLocalToCloud);

    els.savedPalettesGrid?.addEventListener("click", (e) => {
      const delBtn = e.target.closest("[data-saved-del]");
      if (delBtn) {
        e.stopPropagation();
        deleteSavedPalette(delBtn.dataset.savedDel);
        return;
      }
      const card = e.target.closest("[data-saved-load]");
      if (!card) return;
      const item = state.savedList[Number(card.dataset.savedLoad)];
      if (!item) return;
      applyWallPayload(item.mode, item.payload);
      renderWallTab();
      showToast(`Загружена палитра «${item.title}»`);
    });

    els.exportSavedJsonBtn?.addEventListener("click", () => {
      if (!state.savedList.length) { showToast("Список сохранённых палитр пуст."); return; }
      const blob = new Blob([JSON.stringify(state.savedList, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "nesteys-palettes-backup.json";
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      showToast("Бэкап палитр скачан (.json).");
    });

    els.importSavedJsonInput?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      try {
        const text = await file.text();
        const arr = JSON.parse(text);
        if (!Array.isArray(arr)) throw new Error("Неверный формат файла.");
        const valid = arr.filter((x) => x && (x.mode === "mix" || x.mode === "gradient") && x.payload);
        if (!valid.length) { showToast("В файле не найдено валидных палитр."); return; }

        const ae = authEngine();
        if (state.savedSource === "cloud" && ae?.getUser?.() && ae?.savePalette) {
          let added = 0;
          for (const it of valid) {
            const { error } = await ae.savePalette(it.title || "Импорт", it.mode, it.payload);
            if (!error) added++;
          }
          await refreshSavedPalettes();
          showToast(`Импортировано в облако: ${added}.`);
        } else {
          const cur = readLocalPalettes();
          valid.forEach((it) => {
            cur.unshift({
              id: "imp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
              title: String(it.title || "Импорт").slice(0, 60),
              mode: it.mode,
              payload: it.payload,
              created_at: it.created_at || new Date().toISOString()
            });
          });
          writeLocalPalettes(cur);
          state.savedList = cur;
          renderSavedPalettes();
          showToast(`Импортировано в браузер: ${valid.length}.`);
        }
      } catch (err) {
        showToast("Ошибка импорта JSON: " + (err.message || ""));
      }
    });

    els.copyWeBtn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(els.weCommandOutput.textContent); showToast("Команда WorldEdit скопирована!"); }
      catch (_) { showToast("Не удалось скопировать команду."); }
    });
    els.copyListBtn.addEventListener("click", async () => {
      const list = state.wallMode === "gradient"
        ? computeGradientList()
        : state.mixItems.map((x) => BLOCK_MAP.get(x.id)).filter(Boolean);
      const text = list.map((b, i) => `${i + 1}. ${b.name} (${b.id})`).join("\n");
      try { await navigator.clipboard.writeText(text); showToast("Список блоков скопирован!"); }
      catch (_) { showToast("Не удалось скопировать список."); }
    });
    els.exportWallPngBtn.addEventListener("click", () => {
      els.wallPreviewCanvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `nesteys-palette-${state.wallMode}.png`;
        document.body.appendChild(a); a.click(); a.remove();
        URL.revokeObjectURL(url);
        showToast("Превью стены сохранено в PNG!");
      }, "image/png");
    });

    els.colorPickerInput.addEventListener("input", (e) => renderColorPickerResults(e.target.value));
    els.hexInput.addEventListener("input", (e) => {
      let v = e.target.value.trim();
      if (v && !v.startsWith("#")) v = "#" + v;
      if (/^#[0-9a-f]{6}$/i.test(v)) renderColorPickerResults(v);
    });
    els.photoUploadInput.addEventListener("change", (e) => {
      if (e.target.files?.[0]) handlePhotoFile(e.target.files[0]);
      e.target.value = "";
    });
    els.photoDropZone.addEventListener("dragover", (e) => { e.preventDefault(); els.photoDropZone.classList.add("is-dragover"); });
    els.photoDropZone.addEventListener("dragleave", () => els.photoDropZone.classList.remove("is-dragover"));
    els.photoDropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      els.photoDropZone.classList.remove("is-dragover");
      if (e.dataTransfer?.files?.[0]) handlePhotoFile(e.dataTransfer.files[0]);
    });
    els.photoCanvas.addEventListener("click", (e) => {
      const rect = els.photoCanvas.getBoundingClientRect();
      const x = Math.floor(((e.clientX - rect.left) / rect.width) * els.photoCanvas.width);
      const y = Math.floor(((e.clientY - rect.top) / rect.height) * els.photoCanvas.height);
      const g = els.photoCanvas.getContext("2d", { willReadFrequently: true });
      const px = g.getImageData(Math.max(0, x), Math.max(0, y), 1, 1).data;
      renderColorPickerResults(rgbToHex(px[0], px[1], px[2]));
    });
    els.pickerResults.addEventListener("click", (e) => {
      const mBtn = e.target.closest("[data-jump-match]");
      if (mBtn) { state.selectedId = mBtn.dataset.jumpMatch; switchTab("match"); renderBlockCatalog(); renderMatchView(); return; }
      const gBtn = e.target.closest("[data-jump-grad]");
      if (gBtn) { state.wallMode = "gradient"; state.gradStart = gBtn.dataset.jumpGrad; state.gradOverrides = {}; switchTab("gradient"); renderWallTab(); }
    });

    els.bpModalBackdrop.addEventListener("click", closeBlockModal);
    els.bpModalClose.addEventListener("click", closeBlockModal);
    els.bpModalSearch.addEventListener("input", (e) => { state.modalSearch = e.target.value; renderBlockModalGrid(); });
    els.bpModalGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-modal-pick]");
      if (btn) applyModalPick(btn.dataset.modalPick);
    });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape" && !els.blockPickerModal.hidden) closeBlockModal(); });

    const te = texEngine();
    if (te?.subscribe) {
      te.subscribe(() => {
        swatchCache.clear();
        resyncColorsFromPack();
        updatePackStatus();
        renderAll();
      });
    }

    const ae = authEngine();
    if (ae?.subscribe) {
      ae.subscribe(() => {
        refreshSavedPalettes();
      });
    }
  }

  function init() {
    [
      "toolPackStatus", "toolPackInput", "toolPackResetBtn",
      "paneMatch", "paneGradient", "panePicker",
      "catalogCount", "blockSearch", "blockCatPills", "filterHasStairs", "filterNoGravity", "blockGrid",
      "matchSelectedCard", "sendSimilarToWallBtn", "matchSimilarList", "matchLighterList", "matchDarkerList", "matchContrastList", "presetsGrid",
      "gradRandomBtn", "gradOnlyControls", "gradStartBtn", "gradStartSwatch", "gradStartName", "gradSwapBtn",
      "gradUseMid", "gradMidBtn", "gradMidSwatch", "gradMidName", "gradEndBtn", "gradEndSwatch", "gradEndName",
      "gradStepsVal", "gradSteps", "gradNoGravity", "gradSmoothOnly", "mixOnlyControls", "mixWeightsList", "mixAddBlockBtn",
      "gradNoiseVal", "gradNoise", "gradWallSize", "gradReseedBtn", "gradShowGrid",
      "wallStageTitle", "wallBlocksMeta", "gradStrip", "wallPreviewCanvas", "weCommandOutput",
      "copyWeBtn", "copyListBtn", "exportWallPngBtn",
      "savePaletteTitle", "savePaletteBtn", "sharePaletteUrlBtn",
      "savedStorageBadge", "savedLoginHintBtn", "migrateLocalBtn", "exportSavedJsonBtn", "importSavedJsonInput", "savedPalettesGrid",
      "colorPickerInput", "hexInput", "photoUploadInput", "photoDropZone", "photoCanvasWrap", "photoCanvas",
      "pickerHexMeta", "pickerResults",
      "blockPickerModal", "bpModalBackdrop", "bpModalTitle", "bpModalClose", "bpModalSearch", "bpModalGrid",
      "toolToast"
    ].forEach((id) => { els[id] = document.getElementById(id); });

    const te = texEngine();
    if (te?.preloadPalette) {
      const pal = {};
      BLOCKS.forEach((b, i) => { pal[`b${i}`] = { block: b.id, role: b.role }; });
      te.preloadPalette(pal);
    }

    updatePackStatus();
    bindEvents();
    tryLoadFromShareUrl();
    renderAll();
    refreshSavedPalettes();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
