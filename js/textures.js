/* ==========================================================================
   Nesteys Build CAD — Единый движок текстур Minecraft (2D + 3D + ZIP-паки)
   Автоподгрузка ванили (mcasset.cloud + GitHub mirror), грани top/side/bottom,
   составные двери, биомная окраска, встроенный ZIP-парсер и кэш в IndexedDB
   ========================================================================== */

(function () {
  window.NesteysCAD = window.NesteysCAD || {};

  const TILE_SIZE = 64; // Кратно 16, 32 и 64 — без мыла и без ресайза WebGL-текстур
  const MAX_CONCURRENT_FETCH = 8;

  const VANILLA_SOURCES = [
    (name) => `https://assets.mcasset.cloud/1.21.11/assets/minecraft/textures/block/${name}.png`,
    (name) => `https://assets.mcasset.cloud/1.21.4/assets/minecraft/textures/block/${name}.png`,
    (name) => `https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.4/assets/minecraft/textures/block/${name}.png`
  ];

  // Базовые цвета (используются для процедурных заглушек, сметы и упрощённого 3D)
  const BLOCK_COLORS = {
    "minecraft:grass_block": { base: "#528c3e", alt: "#457933" },
    "minecraft:moss_block": { base: "#5e8f38", alt: "#4e7a2c" },
    "minecraft:dirt": { base: "#866043", alt: "#6e4e35" },
    "minecraft:coarse_dirt": { base: "#77553b", alt: "#5f432e" },
    "minecraft:podzol": { base: "#6b5031", alt: "#543e25" },
    "minecraft:dirt_path": { base: "#9a824f", alt: "#826d40" },
    "minecraft:water": { base: "#2f6ce0", alt: "#2457bd" },
    "minecraft:ice": { base: "#7aa7e8", alt: "#6292d9" },
    "minecraft:packed_ice": { base: "#88b2ec", alt: "#6f9de0" },
    "minecraft:sand": { base: "#dfd3a2", alt: "#cbbd8b" },
    "minecraft:sandstone": { base: "#e3d3a1", alt: "#cbb984" },
    "minecraft:smooth_sandstone": { base: "#e6d7a8", alt: "#d2c291" },
    "minecraft:cut_sandstone": { base: "#e0cf9b", alt: "#c7b581" },
    "minecraft:chiseled_sandstone": { base: "#dcc992", alt: "#c4b078" },
    "minecraft:oak_leaves": { base: "#2f6e2d", alt: "#245722" },
    "minecraft:spruce_leaves": { base: "#275338", alt: "#1d402b" },
    "minecraft:birch_leaves": { base: "#4d7d38", alt: "#3d662b" },
    "minecraft:dark_oak_leaves": { base: "#245724", alt: "#1b441b" },
    "minecraft:azalea_leaves": { base: "#437531", alt: "#355e26" },
    "minecraft:flowering_azalea_leaves": { base: "#527c3a", alt: "#a85c94" },
    "minecraft:smooth_stone": { base: "#a3a6aa", alt: "#8c9096" },
    "minecraft:smooth_stone_slab": { base: "#a3a6aa", alt: "#8c9096" },
    "minecraft:stone": { base: "#7d8085", alt: "#6c6f75" },
    "minecraft:cobblestone": { base: "#74777c", alt: "#53565c" },
    "minecraft:gravel": { base: "#858282", alt: "#6d6a6a" },
    "minecraft:stone_bricks": { base: "#7a7e84", alt: "#5a5d64" },
    "minecraft:bricks": { base: "#9b5645", alt: "#6f3d32" },
    "minecraft:mud_bricks": { base: "#8b6d53", alt: "#6d533d" },
    "minecraft:andesite": { base: "#878a8e", alt: "#6c6f73" },
    "minecraft:polished_andesite": { base: "#8b8f94", alt: "#73777c" },
    "minecraft:diorite": { base: "#c8c9cc", alt: "#a5a7ab" },
    "minecraft:polished_diorite": { base: "#cfd0d4", alt: "#b0b2b8" },
    "minecraft:granite": { base: "#9c6c59", alt: "#7f5545" },
    "minecraft:polished_granite": { base: "#a2725e", alt: "#855a48" },
    "minecraft:deepslate": { base: "#4d5058", alt: "#3c3f46" },
    "minecraft:cobbled_deepslate": { base: "#484b52", alt: "#36383f" },
    "minecraft:polished_deepslate": { base: "#474a52", alt: "#34373e" },
    "minecraft:deepslate_bricks": { base: "#464950", alt: "#32343a" },
    "minecraft:deepslate_tiles": { base: "#393c42", alt: "#282a30" },
    "minecraft:blackstone": { base: "#2b2830", alt: "#1d1b22" },
    "minecraft:polished_blackstone": { base: "#34313b", alt: "#25222b" },
    "minecraft:basalt": { base: "#4e4f54", alt: "#3a3b40" },
    "minecraft:tuff": { base: "#6c6d66", alt: "#565750" },
    "minecraft:calcite": { base: "#dfe0dc", alt: "#c5c7c2" },
    "minecraft:quartz_block": { base: "#e8e3da", alt: "#d4cec3" },
    "minecraft:quartz_pillar": { base: "#eae5dc", alt: "#d1cbc0" },
    "minecraft:smooth_quartz": { base: "#ece7de", alt: "#d8d2c7" },
    "minecraft:oak_planks": { base: "#a68350", alt: "#7f6138" },
    "minecraft:spruce_planks": { base: "#735432", alt: "#573e23" },
    "minecraft:birch_planks": { base: "#c9b885", alt: "#ae9d6c" },
    "minecraft:dark_oak_planks": { base: "#4a321c", alt: "#362313" },
    "minecraft:oak_log": { base: "#6d5533", alt: "#523f24" },
    "minecraft:spruce_log": { base: "#3d2917", alt: "#2b1c0f" },
    "minecraft:iron_block": { base: "#d6d9dc", alt: "#b5bac0" },
    "minecraft:gold_block": { base: "#f2c938", alt: "#cf9e19" },
    "minecraft:copper_block": { base: "#c06b4f", alt: "#99513a" },
    "minecraft:oxidized_copper": { base: "#52a284", alt: "#3f7e67" },
    "minecraft:ochre_froglight": { base: "#f5e3a4", alt: "#dec270" },
    "minecraft:sea_lantern": { base: "#b4e2da", alt: "#88c4bc" },
    "minecraft:glowstone": { base: "#dfb965", alt: "#b38b3c" },
    "minecraft:redstone_lamp": { base: "#b88a44", alt: "#7d5824" },
    "minecraft:lantern": { base: "#e8b94f", alt: "#4b515c" },
    "minecraft:terracotta": { base: "#985e44", alt: "#7c4a34" },
    "minecraft:light_gray_stained_glass_pane": { base: "#93a3b5", alt: "#cbd5e1" },
    "minecraft:gray_stained_glass_pane": { base: "#4d5561", alt: "#7c8594" },
    "minecraft:glass_pane": { base: "#a7c8dc", alt: "#e0f2fe" },
    "minecraft:glass": { base: "#9cc2d9", alt: "#dbeafe" },
    "minecraft:iron_bars": { base: "#8e949c", alt: "#4b5058" },
    "minecraft:rail": { base: "#7e8287", alt: "#52463a" },
    "minecraft:powered_rail": { base: "#c99b2e", alt: "#8c302b" },
    "minecraft:iron_door": { base: "#c8cdd2", alt: "#7d848d" },
    "minecraft:oak_door": { base: "#9b7444", alt: "#644827" },
    "minecraft:spruce_door": { base: "#6f5030", alt: "#4d351d" },
    "minecraft:dark_oak_door": { base: "#4d311a", alt: "#331f0f" },
    "minecraft:snow_block": { base: "#eff4f8", alt: "#d7e2ec" },
    "minecraft:poppy": { base: "#d63b3b", alt: "#4b7a2c" },
    "minecraft:dandelion": { base: "#f2cf38", alt: "#4b7a2c" }
  };

  const DYE_COLORS = [
    ["light_gray", "#94999e", "#7d8287"],
    ["light_blue", "#4ca5dc", "#3886b8"],
    ["white", "#dcdfe3", "#c4c8ce"],
    ["gray", "#464c55", "#363b43"],
    ["black", "#242830", "#181b21"],
    ["yellow", "#f0c21a", "#cfa30e"],
    ["red", "#c6353a", "#a3272c"],
    ["orange", "#df7a26", "#bc6117"],
    ["brown", "#785035", "#5f3d26"],
    ["lime", "#6fc42d", "#57a31f"],
    ["green", "#49792b", "#386020"],
    ["cyan", "#257d8a", "#1b616c"],
    ["blue", "#3353a8", "#264087"],
    ["purple", "#7b3fa8", "#612e87"],
    ["magenta", "#b9469d", "#96337e"],
    ["pink", "#df82a4", "#bf6587"]
  ];

  // Карта соответствия имён блоков -> имён PNG-текстур по граням
  const EXPLICIT_FACES = {
    grass_block: {
      top: { name: "grass_block_top", tint: "#79c05a" },
      side: { name: "grass_block_side", overlay: "grass_block_side_overlay", overlayTint: "#79c05a" },
      bottom: { name: "dirt" }
    },
    podzol: {
      top: { name: "podzol_top" },
      side: { name: "podzol_side" },
      bottom: { name: "dirt" }
    },
    mycelium: {
      top: { name: "mycelium_top" },
      side: { name: "mycelium_side" },
      bottom: { name: "dirt" }
    },
    dirt_path: {
      top: { name: "dirt_path_top" },
      side: { name: "dirt_path_side" },
      bottom: { name: "dirt" }
    },
    sandstone: {
      top: { name: "sandstone_top" },
      side: { name: "sandstone" },
      bottom: { name: "sandstone_bottom" }
    },
    smooth_sandstone: {
      top: { name: "sandstone_top" },
      side: { name: "sandstone_top" },
      bottom: { name: "sandstone_top" }
    },
    cut_sandstone: {
      top: { name: "sandstone_top" },
      side: { name: "cut_sandstone" },
      bottom: { name: "sandstone_top" }
    },
    chiseled_sandstone: {
      top: { name: "sandstone_top" },
      side: { name: "chiseled_sandstone" },
      bottom: { name: "sandstone_top" }
    },
    red_sandstone: {
      top: { name: "red_sandstone_top" },
      side: { name: "red_sandstone" },
      bottom: { name: "red_sandstone_bottom" }
    },
    smooth_red_sandstone: {
      top: { name: "red_sandstone_top" },
      side: { name: "red_sandstone_top" },
      bottom: { name: "red_sandstone_top" }
    },
    quartz_block: {
      top: { name: "quartz_block_top" },
      side: { name: "quartz_block_side" },
      bottom: { name: "quartz_block_bottom" }
    },
    smooth_quartz: {
      top: { name: "quartz_block_bottom" },
      side: { name: "quartz_block_bottom" },
      bottom: { name: "quartz_block_bottom" }
    },
    quartz_pillar: {
      top: { name: "quartz_pillar_top" },
      side: { name: "quartz_pillar" },
      bottom: { name: "quartz_pillar_top" }
    },
    chiseled_quartz_block: {
      top: { name: "chiseled_quartz_block_top" },
      side: { name: "chiseled_quartz_block" },
      bottom: { name: "chiseled_quartz_block_top" }
    },
    smooth_stone_slab: {
      top: { name: "smooth_stone" },
      side: { name: "smooth_stone_slab_side" },
      bottom: { name: "smooth_stone" }
    },
    deepslate: {
      top: { name: "deepslate_top" },
      side: { name: "deepslate" },
      bottom: { name: "deepslate_top" }
    },
    basalt: {
      top: { name: "basalt_top" },
      side: { name: "basalt_side" },
      bottom: { name: "basalt_top" }
    },
    polished_basalt: {
      top: { name: "polished_basalt_top" },
      side: { name: "polished_basalt_side" },
      bottom: { name: "polished_basalt_top" }
    },
    ochre_froglight: {
      top: { name: "ochre_froglight_top" },
      side: { name: "ochre_froglight_side" },
      bottom: { name: "ochre_froglight_top" }
    },
    verdant_froglight: {
      top: { name: "verdant_froglight_top" },
      side: { name: "verdant_froglight_side" },
      bottom: { name: "verdant_froglight_top" }
    },
    pearlescent_froglight: {
      top: { name: "pearlescent_froglight_top" },
      side: { name: "pearlescent_froglight_side" },
      bottom: { name: "pearlescent_froglight_top" }
    },
    bookshelf: {
      top: { name: "oak_planks" },
      side: { name: "bookshelf" },
      bottom: { name: "oak_planks" }
    },
    crafting_table: {
      top: { name: "crafting_table_top" },
      side: { name: "crafting_table_front" },
      bottom: { name: "oak_planks" }
    },
    furnace: {
      top: { name: "furnace_top" },
      side: { name: "furnace_front" },
      bottom: { name: "furnace_top" }
    },
    water: {
      top: { name: "water_still", tint: "#3f76e4" },
      side: { name: "water_still", tint: "#3f76e4" },
      bottom: { name: "water_still", tint: "#3f76e4" }
    },
    lava: {
      top: { name: "lava_still" },
      side: { name: "lava_still" },
      bottom: { name: "lava_still" }
    },
    snow_block: {
      top: { name: "snow" },
      side: { name: "snow" },
      bottom: { name: "snow" }
    },
    magma_block: {
      top: { name: "magma" },
      side: { name: "magma" },
      bottom: { name: "magma" }
    },
    bone_block: {
      top: { name: "bone_block_top" },
      side: { name: "bone_block_side" },
      bottom: { name: "bone_block_top" }
    },
    hay_block: {
      top: { name: "hay_block_top" },
      side: { name: "hay_block_side" },
      bottom: { name: "hay_block_top" }
    }
  };

  // Маппинг базы производных блоков (*_stairs, *_slab, *_wall, *_fence и т.д.)
  const DERIVED_BASE_MAP = {
    oak: "oak_planks",
    spruce: "spruce_planks",
    birch: "birch_planks",
    jungle: "jungle_planks",
    acacia: "acacia_planks",
    dark_oak: "dark_oak_planks",
    mangrove: "mangrove_planks",
    cherry: "cherry_planks",
    bamboo: "bamboo_planks",
    crimson: "crimson_planks",
    warped: "warped_planks",
    stone_brick: "stone_bricks",
    mossy_stone_brick: "mossy_stone_bricks",
    brick: "bricks",
    mud_brick: "mud_bricks",
    nether_brick: "nether_bricks",
    red_nether_brick: "red_nether_bricks",
    deepslate_brick: "deepslate_bricks",
    deepslate_tile: "deepslate_tiles",
    polished_blackstone_brick: "polished_blackstone_bricks",
    end_stone_brick: "end_stone_bricks",
    prismarine_brick: "prismarine_bricks",
    tuff_brick: "tuff_bricks",
    quartz: "quartz_block",
    smooth_quartz: "smooth_quartz",
    purpur: "purpur_block",
    petrified_oak: "oak_planks"
  };

  const LEAF_TINTS = {
    oak_leaves: "#5ea83a",
    jungle_leaves: "#4ea828",
    acacia_leaves: "#6ba338",
    dark_oak_leaves: "#4f9430",
    mangrove_leaves: "#5b9e32",
    spruce_leaves: "#619961",
    birch_leaves: "#80a755"
  };

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function hexToRgb(hex) {
    const clean = String(hex || "#ffffff").replace("#", "");
    const n = parseInt(clean.length === 3
      ? clean.split("").map((c) => c + c).join("")
      : clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function parseBlockId(blockId) {
    const raw = String(blockId || "minecraft:stone").trim().toLowerCase();
    const colon = raw.indexOf(":");
    if (colon >= 0) {
      return { ns: raw.slice(0, colon) || "minecraft", name: raw.slice(colon + 1) };
    }
    return { ns: "minecraft", name: raw };
  }

  function getBlockColorPair(blockId, role) {
    const id = String(blockId || "minecraft:stone").toLowerCase();
    if (BLOCK_COLORS[id]) return BLOCK_COLORS[id];

    const { name } = parseBlockId(id);

    if (/(concrete|terracotta|wool|carpet|glass|banner|bed)/.test(name)) {
      for (const [prefix, base, alt] of DYE_COLORS) {
        if (name.startsWith(prefix + "_")) {
          if (name.includes("terracotta")) return { base: alt, alt: base };
          return { base, alt };
        }
      }
    }

    if (name.includes("leaves")) return { base: "#2f6e2d", alt: "#235421" };
    if (name.includes("grass") || name.includes("moss") || name.includes("fern")) return { base: "#528c3e", alt: "#437532" };
    if (name.includes("water") || name.includes("seagrass") || name.includes("kelp")) return { base: "#2f6ce0", alt: "#2457bd" };
    if (name.includes("sandstone")) return { base: "#e2d2a0", alt: "#cab883" };
    if (name.includes("sand")) return { base: "#dfd3a2", alt: "#cbbd8b" };
    if (name.includes("deepslate") || name.includes("blackstone") || name.includes("basalt")) return { base: "#43474f", alt: "#30333a" };
    if (name.includes("quartz") || name.includes("calcite") || name.includes("snow")) return { base: "#e6e2da", alt: "#cfc9be" };
    if (name.includes("stone_brick") || name.includes("cobble") || name.includes("andesite") || name.includes("stone") || name.includes("gravel")) {
      return { base: "#7e8287", alt: "#666a70" };
    }
    if (name.includes("brick")) return { base: "#9b5645", alt: "#733e32" };
    if (name.includes("spruce") || name.includes("dark_oak")) return { base: "#674b2c", alt: "#4e371f" };
    if (name.includes("birch")) return { base: "#c8b784", alt: "#ad9c6a" };
    if (name.includes("oak") || name.includes("wood") || name.includes("plank") || name.includes("log") || name.includes("fence")) {
      return { base: "#a17e4d", alt: "#7d6037" };
    }
    if (name.includes("glass")) return { base: "#93b4cc", alt: "#cde4f5" };
    if (name.includes("rail") || name.includes("iron") || name.includes("anvil")) return { base: "#8e949c", alt: "#60656d" };
    if (name.includes("lamp") || name.includes("lantern") || name.includes("glow") || name.includes("gold") || name.includes("froglight")) {
      return { base: "#e6be4c", alt: "#bd962c" };
    }
    if (name.includes("dirt") || name.includes("mud")) return { base: "#7d5a3f", alt: "#63462f" };
    if (name.includes("copper")) return { base: "#6aa08b", alt: "#4e7c6b" };

    if (role === "glass") return { base: "#93a3b5", alt: "#dbeafe" };
    if (role === "shaft") return { base: "#7e4456", alt: "#ee225a" };
    if (role === "road") return { base: "#383d46", alt: "#2c313a" };
    if (role === "water") return { base: "#2f6ce0", alt: "#2457bd" };
    if (role === "park" || role === "tree") return { base: "#4d853a", alt: "#3a692b" };

    const h = hashString(id);
    const hue = h % 360;
    const sat = 18 + (h % 24);
    const light = 42 + ((h >> 8) % 22);
    return {
      base: `hsl(${hue}, ${sat}%, ${light}%)`,
      alt: `hsl(${hue}, ${sat}%, ${Math.max(18, light - 12)}%)`
    };
  }

  function resolveTextureSpec(blockId, face = "top") {
    const { ns, name } = parseBlockId(blockId);

    // Специальная составная текстура 2-блочной двери для 3D
    if (face === "door" && name.endsWith("_door")) {
      return { ns, compositeDoor: true, topName: `${name}_top`, bottomName: `${name}_bottom` };
    }
    if (name.endsWith("_door")) {
      return { ns, name: `${name}_top` };
    }

    // Явная таблица граней
    if (EXPLICIT_FACES[name]) {
      const f = EXPLICIT_FACES[name][face] || EXPLICIT_FACES[name].side || EXPLICIT_FACES[name].top;
      return { ns, ...f };
    }

    // Брёвна и кора
    if (name.endsWith("_log") || name.endsWith("_stem")) {
      return { ns, name: face === "top" || face === "bottom" ? `${name}_top` : name };
    }
    if (name.endsWith("_wood")) {
      return { ns, name: name.replace(/_wood$/, "_log") };
    }

    // Листва с биомной окраской
    if (LEAF_TINTS[name]) {
      return { ns, name, tint: LEAF_TINTS[name] };
    }

    // Ковры -> шерсть
    if (name.endsWith("_carpet")) {
      return { ns, name: name.replace(/_carpet$/, "_wool") };
    }

    // Стеклянные панели -> соответствующее стекло
    if (name === "glass_pane") {
      return { ns, name: "glass" };
    }
    if (name.endsWith("_stained_glass_pane")) {
      return { ns, name: name.replace(/_pane$/, "") };
    }

    // Производные блоки (ступени, плиты, ограды, заборы, калитки, кнопки, нажимные плиты)
    const derivedMatch = name.match(/^(.+)_(stairs|slab|wall|fence_gate|fence|pressure_plate|button)$/);
    if (derivedMatch) {
      const baseRaw = derivedMatch[1];
      const mappedBase = DERIVED_BASE_MAP[baseRaw] || baseRaw;
      if (EXPLICIT_FACES[mappedBase]) {
        const f = EXPLICIT_FACES[mappedBase][face] || EXPLICIT_FACES[mappedBase].side || EXPLICIT_FACES[mappedBase].top;
        return { ns, ...f };
      }
      return { ns, name: mappedBase };
    }

    return { ns, name };
  }

  // Быстрая процедурная заглушка 16×16 (масштабируется до TILE_SIZE без размытия)
  function drawProceduralFallback(canvas, blockId, role, face) {
    const isDoorComposite = face === "door";
    const tmp = document.createElement("canvas");
    tmp.width = 16;
    tmp.height = isDoorComposite ? 32 : 16;
    const g = tmp.getContext("2d");
    const id = String(blockId || "minecraft:stone").toLowerCase();
    const { base, alt } = getBlockColorPair(id, role);
    const seed = hashString(`${id}|${face}`);
    const rand = (n) => ((seed ^ (n * 2654435761)) >>> 0) % 100;

    if (id.includes("glass")) {
      g.fillStyle = "rgba(147, 197, 253, 0.28)";
      g.fillRect(0, 0, 16, 16);
      g.strokeStyle = alt;
      g.lineWidth = 1;
      g.strokeRect(0.5, 0.5, 15, 15);
      g.fillStyle = "rgba(255, 255, 255, 0.65)";
      g.fillRect(3, 3, 2, 1);
      g.fillRect(2, 4, 2, 1);
      g.fillRect(10, 11, 2, 1);
      g.fillRect(11, 10, 2, 1);
    } else if (id.includes("iron_bars")) {
      g.clearRect(0, 0, 16, 16);
      g.fillStyle = base;
      g.fillRect(3, 0, 2, 16);
      g.fillRect(11, 0, 2, 16);
      g.fillRect(0, 4, 16, 2);
      g.fillRect(0, 11, 16, 2);
      g.fillStyle = alt;
      g.fillRect(3, 4, 2, 2);
      g.fillRect(11, 11, 2, 2);
    } else if (id.includes("door")) {
      const h = tmp.height;
      g.fillStyle = base;
      g.fillRect(0, 0, 16, h);
      g.fillStyle = alt;
      g.fillRect(0, 0, 16, 1);
      g.fillRect(0, h - 1, 16, 1);
      g.fillRect(0, 0, 1, h);
      g.fillRect(15, 0, 1, h);
      g.fillStyle = "#262B36";
      g.fillRect(3, 3, 4, 5);
      g.fillRect(9, 3, 4, 5);
      g.fillStyle = alt;
      g.fillRect(3, h - 10, 10, 6);
      g.fillStyle = "#FFC400";
      g.fillRect(12, Math.floor(h * 0.48), 2, 2);
    } else if (id.includes("grass_block") && face === "side") {
      g.fillStyle = "#866043";
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = "#6e4e35";
      for (let i = 0; i < 24; i++) g.fillRect(rand(i * 3 + 1) % 16, 4 + (rand(i * 3 + 2) % 12), 1, 1);
      g.fillStyle = "#528c3e";
      g.fillRect(0, 0, 16, 4);
      g.fillStyle = "#457933";
      for (let x = 0; x < 16; x += 2) g.fillRect(x, 3 + (rand(x + 9) % 2), 1, 2);
    } else if (id.includes("planks")) {
      g.fillStyle = base;
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = alt;
      for (let y = 3; y < 16; y += 4) g.fillRect(0, y, 16, 1);
      g.fillRect(6, 0, 1, 4);
      g.fillRect(12, 4, 1, 4);
      g.fillRect(3, 8, 1, 4);
      g.fillRect(9, 12, 1, 4);
    } else if (id.includes("pillar") && face === "side") {
      g.fillStyle = base;
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = alt;
      for (let x = 2; x < 16; x += 4) g.fillRect(x, 0, 1, 16);
    } else if (id.includes("brick") || id.includes("tiles")) {
      g.fillStyle = base;
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = alt;
      for (let y = 3; y < 16; y += 4) g.fillRect(0, y, 16, 1);
      g.fillRect(7, 0, 1, 4);
      g.fillRect(15, 0, 1, 4);
      g.fillRect(3, 4, 1, 4);
      g.fillRect(11, 4, 1, 4);
      g.fillRect(7, 8, 1, 4);
      g.fillRect(15, 8, 1, 4);
      g.fillRect(3, 12, 1, 4);
      g.fillRect(11, 12, 1, 4);
    } else if (id.includes("leaves")) {
      g.fillStyle = base;
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = alt;
      for (let i = 0; i < 42; i++) {
        g.fillRect(rand(i * 3 + 1) % 16, rand(i * 3 + 2) % 16, 2, 2);
      }
      g.fillStyle = "rgba(255,255,255,0.08)";
      for (let i = 0; i < 16; i++) {
        g.fillRect(rand(i * 5 + 3) % 16, rand(i * 5 + 4) % 16, 1, 1);
      }
    } else if (id.includes("water")) {
      g.fillStyle = base;
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = alt;
      g.fillRect(2, 3, 5, 1);
      g.fillRect(9, 8, 5, 1);
      g.fillRect(3, 13, 6, 1);
      g.fillStyle = "rgba(255,255,255,0.12)";
      g.fillRect(3, 2, 4, 1);
      g.fillRect(10, 7, 4, 1);
    } else if (id.includes("smooth_stone") || id.includes("sandstone") || id.includes("polished_") || id.includes("quartz")) {
      g.fillStyle = base;
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = alt;
      g.fillRect(0, 0, 16, 1);
      g.fillRect(0, 15, 16, 1);
      g.fillRect(0, 0, 1, 16);
      g.fillRect(15, 0, 1, 16);
      g.fillStyle = "rgba(255,255,255,0.12)";
      g.fillRect(1, 1, 14, 1);
    } else {
      g.fillStyle = base;
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = alt;
      for (let i = 0; i < 28; i++) {
        g.fillRect(rand(i * 3 + 1) % 16, rand(i * 3 + 2) % 16, 1, 1);
      }
      g.fillStyle = "rgba(255,255,255,0.06)";
      for (let i = 0; i < 12; i++) {
        g.fillRect(rand(i * 5 + 7) % 16, rand(i * 5 + 9) % 16, 1, 1);
      }
    }

    const out = canvas.getContext("2d");
    out.clearRect(0, 0, canvas.width, canvas.height);
    out.imageSmoothingEnabled = false;
    out.drawImage(tmp, 0, 0, canvas.width, canvas.height);
  }

  function drawCroppedFrame(img, targetW, targetH, tintHex = null) {
    // Анимированные ленты Minecraft имеют высоту, кратную ширине — берём первый кадр (0..w)
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const frameH = srcH > srcW && srcH % srcW === 0 ? srcW : srcH;

    const c = document.createElement("canvas");
    c.width = targetW;
    c.height = targetH;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, srcW, frameH, 0, 0, targetW, targetH);

    if (tintHex) {
      const [tr, tg, tb] = hexToRgb(tintHex);
      const idata = ctx.getImageData(0, 0, targetW, targetH);
      const d = idata.data;
      for (let i = 0; i < d.length; i += 4) {
        d[i] = Math.round((d[i] * tr) / 255);
        d[i + 1] = Math.round((d[i + 1] * tg) / 255);
        d[i + 2] = Math.round((d[i + 2] * tb) / 255);
      }
      ctx.putImageData(idata, 0, 0);
    }
    return c;
  }

  // --------------------------------------------------------------------------
  // Встроенный ZIP-распаковщик (Central Directory + DecompressionStream)
  // --------------------------------------------------------------------------
  async function inflateRaw(compressedBytes) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("Ваш браузер не поддерживает DecompressionStream для распаковки ZIP.");
    }
    const ds = new DecompressionStream("deflate-raw");
    const writer = ds.writable.getWriter();
    writer.write(compressedBytes);
    writer.close();
    const res = new Response(ds.readable);
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  }

  function normalizeZipEntryToKeys(rawPath) {
    const norm = String(rawPath || "").replace(/\\/g, "/").replace(/^\/+/, "");
    const lower = norm.toLowerCase();
    if (!lower.endsWith(".png")) return null;
    if (lower.startsWith("__macosx/") || lower.includes("/._")) return null;

    // 1. Стандартный ресурспак Minecraft: assets/<ns>/textures/block(s)/<subpath>.png
    const m = lower.match(/(?:^|\/)assets\/([^/]+)\/textures\/blocks?\/(.+)\.png$/);
    if (m) {
      const ns = m[1];
      const sub = m[2];
      const baseName = sub.includes("/") ? sub.slice(sub.lastIndexOf("/") + 1) : sub;
      const keys = [`${ns}:${sub}`];
      if (baseName !== sub) keys.push(`${ns}:${baseName}`);
      if (ns === "minecraft") {
        keys.push(sub);
        if (baseName !== sub) keys.push(baseName);
      }
      return { priority: 2, keys };
    }

    // 2. Плоский ZIP или папка textures/block без префикса assets/
    if (/(?:^|\/)(?:items?|entity|gui|font|particle|colormap|environment|mob_effect|painting|models|trims|misc)\//.test(lower)) {
      return null;
    }
    const base = lower.slice(lower.lastIndexOf("/") + 1, -4);
    if (!base) return null;
    return { priority: 1, keys: [base, `minecraft:${base}`] };
  }

  async function extractBlockPngsFromZip(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    const len = bytes.length;

    // Поиск End of Central Directory (0x06054b50)
    let eocdPos = -1;
    const minPos = Math.max(0, len - 65557);
    for (let i = len - 22; i >= minPos; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdPos = i;
        break;
      }
    }
    if (eocdPos < 0) {
      throw new Error("Файл не является корректным ZIP-архивом.");
    }

    const totalEntries = view.getUint16(eocdPos + 10, true);
    const cdOffset = view.getUint32(eocdPos + 16, true);
    const decoder = new TextDecoder("utf-8");

    const fileBlobs = new Map();
    const priorities = new Map();
    let uniquePngs = 0;

    let pos = cdOffset;
    for (let i = 0; i < totalEntries; i++) {
      if (pos + 46 > len || view.getUint32(pos, true) !== 0x02014b50) break;

      const method = view.getUint16(pos + 10, true);
      const compSize = view.getUint32(pos + 20, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const localOffset = view.getUint32(pos + 42, true);

      const entryName = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      pos += 46 + nameLen + extraLen + commentLen;

      if (entryName.endsWith("/") || compSize === 0) continue;
      const mapped = normalizeZipEntryToKeys(entryName);
      if (!mapped) continue;

      if (localOffset + 30 > len || view.getUint32(localOffset, true) !== 0x04034b50) continue;
      const lfNameLen = view.getUint16(localOffset + 26, true);
      const lfExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lfNameLen + lfExtraLen;
      if (dataStart + compSize > len) continue;

      let pngBytes;
      if (method === 0) {
        pngBytes = bytes.slice(dataStart, dataStart + compSize);
      } else if (method === 8) {
        pngBytes = await inflateRaw(bytes.subarray(dataStart, dataStart + compSize));
      } else {
        continue;
      }

      const blob = new Blob([pngBytes], { type: "image/png" });
      let storedAny = false;
      mapped.keys.forEach((k) => {
        if ((priorities.get(k) || 0) <= mapped.priority) {
          fileBlobs.set(k, blob);
          priorities.set(k, mapped.priority);
          storedAny = true;
        }
      });
      if (storedAny) uniquePngs++;
    }

    if (uniquePngs === 0) {
      throw new Error("В ZIP-архиве не найдено PNG-текстур блоков.");
    }

    return { fileBlobs, uniquePngs };
  }

  // --------------------------------------------------------------------------
  // Сохранение пользовательского ZIP-пака в IndexedDB
  // --------------------------------------------------------------------------
  const IDB_NAME = "nesteys-cad-textures";
  const IDB_STORE = "packs";

  function openPackDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("no-idb"));
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function savePackToIdb(packName, fileBlobs, uniquePngs) {
    try {
      const db = await openPackDb();
      const entries = Array.from(fileBlobs.entries());
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put({ packName, uniquePngs, entries }, "active");
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      // Игнорируем в приватном режиме или при нехватке квоты
    }
  }

  async function loadPackFromIdb() {
    try {
      const db = await openPackDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get("active");
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  async function deletePackFromIdb() {
    try {
      const db = await openPackDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).delete("active");
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // Менеджер кэша, очереди загрузок и подписки на обновления
  // --------------------------------------------------------------------------
  const tileEntries = new Map(); // cacheKey -> { blockId, role, face, canvas, realLoaded, epoch }
  const rawImageCache = new Map(); // texKey -> Promise<HTMLImageElement | null>
  const customPackBlobs = new Map(); // key -> Blob
  const listeners = new Set();

  let customPackName = "";
  let customPackCount = 0;
  let packEpoch = 1;
  let version = 1;
  let notifyTimer = 0;

  let activeFetches = 0;
  const fetchQueue = [];

  function scheduleNotify() {
    version++;
    if (notifyTimer) return;
    notifyTimer = setTimeout(() => {
      notifyTimer = 0;
      listeners.forEach((fn) => {
        try {
          fn(version);
        } catch (_) {}
      });
    }, 55);
  }

  function enqueueTask(fn) {
    return new Promise((resolve) => {
      fetchQueue.push({ fn, resolve });
      drainQueue();
    });
  }

  function drainQueue() {
    while (activeFetches < MAX_CONCURRENT_FETCH && fetchQueue.length > 0) {
      const item = fetchQueue.shift();
      activeFetches++;
      Promise.resolve()
        .then(item.fn)
        .then(item.resolve, () => item.resolve(null))
        .finally(() => {
          activeFetches--;
          drainQueue();
        });
    }
  }

  function loadImageFromUrl(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  function loadImageFromBlob(blob) {
    return new Promise((resolve) => {
      const objUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(null);
      };
      img.src = objUrl;
    });
  }

  function getCustomBlob(ns, name) {
    if (customPackBlobs.size === 0) return null;
    return (
      customPackBlobs.get(`${ns}:${name}`) ||
      customPackBlobs.get(name) ||
      customPackBlobs.get(`minecraft:${name}`) ||
      null
    );
  }

  function fetchRawTextureImage(ns, name) {
    const cacheKey = `${packEpoch}|${ns}:${name}`;
    if (rawImageCache.has(cacheKey)) return rawImageCache.get(cacheKey);

    const promise = enqueueTask(async () => {
      // 1. Приоритет — загруженный пользователем .zip ресурспак
      const blob = getCustomBlob(ns, name);
      if (blob) {
        const img = await loadImageFromBlob(blob);
        if (img) return img;
      }

      // 2. Онлайн-источники ванильных текстур
      for (const buildUrl of VANILLA_SOURCES) {
        const img = await loadImageFromUrl(buildUrl(name));
        if (img) return img;
      }
      return null;
    });

    rawImageCache.set(cacheKey, promise);
    return promise;
  }

  async function hydrateTileEntry(entry) {
    const myEpoch = packEpoch;
    const spec = resolveTextureSpec(entry.blockId, entry.face);

    if (spec.compositeDoor) {
      const [topImg, botImg] = await Promise.all([
        fetchRawTextureImage(spec.ns, spec.topName),
        fetchRawTextureImage(spec.ns, spec.bottomName)
      ]);
      if (myEpoch !== packEpoch || (!topImg && !botImg)) return;

      const ctx = entry.canvas.getContext("2d");
      ctx.clearRect(0, 0, entry.canvas.width, entry.canvas.height);
      ctx.imageSmoothingEnabled = false;
      if (topImg) {
        const fTop = drawCroppedFrame(topImg, TILE_SIZE, TILE_SIZE);
        ctx.drawImage(fTop, 0, 0);
      }
      if (botImg) {
        const fBot = drawCroppedFrame(botImg, TILE_SIZE, TILE_SIZE);
        ctx.drawImage(fBot, 0, TILE_SIZE);
      }
      entry.realLoaded = true;
      scheduleNotify();
      return;
    }

    const baseImg = await fetchRawTextureImage(spec.ns, spec.name);
    if (myEpoch !== packEpoch || !baseImg) return;

    const baseFrame = drawCroppedFrame(baseImg, TILE_SIZE, TILE_SIZE, spec.tint || null);
    const ctx = entry.canvas.getContext("2d");
    ctx.clearRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(baseFrame, 0, 0);

    if (spec.overlay) {
      const ovImg = await fetchRawTextureImage(spec.ns, spec.overlay);
      if (myEpoch !== packEpoch) return;
      if (ovImg) {
        const ovFrame = drawCroppedFrame(ovImg, TILE_SIZE, TILE_SIZE, spec.overlayTint || null);
        ctx.drawImage(ovFrame, 0, 0);
      }
    }

    entry.realLoaded = true;
    scheduleNotify();
  }

  function getTileCanvas(blockId, role = "wall", face = "top") {
    const id = String(blockId || "minecraft:stone").toLowerCase();
    const key = `${id}|${face}`;
    let entry = tileEntries.get(key);

    if (!entry) {
      const canvas = document.createElement("canvas");
      canvas.width = TILE_SIZE;
      canvas.height = face === "door" ? TILE_SIZE * 2 : TILE_SIZE;
      drawProceduralFallback(canvas, id, role, face);
      entry = { blockId: id, role, face, canvas, realLoaded: false, epoch: packEpoch };
      tileEntries.set(key, entry);
      hydrateTileEntry(entry);
    } else if (entry.epoch !== packEpoch) {
      entry.epoch = packEpoch;
      entry.realLoaded = false;
      drawProceduralFallback(entry.canvas, id, role, face);
      hydrateTileEntry(entry);
    }

    return entry.canvas;
  }

  function reloadAllExistingTiles() {
    packEpoch++;
    rawImageCache.clear();
    tileEntries.forEach((entry) => {
      entry.epoch = packEpoch;
      entry.realLoaded = false;
      drawProceduralFallback(entry.canvas, entry.blockId, entry.role, entry.face);
      hydrateTileEntry(entry);
    });
    scheduleNotify();
  }

  async function loadResourcePackZip(file) {
    if (!file) throw new Error("Файл не выбран.");
    const buf = await file.arrayBuffer();
    const { fileBlobs, uniquePngs } = await extractBlockPngsFromZip(buf);

    customPackBlobs.clear();
    fileBlobs.forEach((blob, k) => customPackBlobs.set(k, blob));
    customPackName = file.name.replace(/\.zip$/i, "");
    customPackCount = uniquePngs;

    reloadAllExistingTiles();
    savePackToIdb(customPackName, customPackBlobs, customPackCount);

    return { packName: customPackName, count: customPackCount };
  }

  async function clearResourcePack() {
    customPackBlobs.clear();
    customPackName = "";
    customPackCount = 0;
    await deletePackFromIdb();
    reloadAllExistingTiles();
  }

  function preloadPalette(palette) {
    if (!palette || typeof palette !== "object") return;
    Object.values(palette).forEach((entry) => {
      if (!entry || entry.role === "air" || !entry.block) return;
      getTileCanvas(entry.block, entry.role, "top");
      getTileCanvas(entry.block, entry.role, "side");
      const { name } = parseBlockId(entry.block);
      if (name.endsWith("_door")) {
        getTileCanvas(entry.block, entry.role, "door");
      }
    });
  }

  // Восстанавливаем сохранённый пользователем ZIP-пак при открытии страницы
  loadPackFromIdb().then((saved) => {
    if (!saved || !Array.isArray(saved.entries) || saved.entries.length === 0) return;
    customPackBlobs.clear();
    saved.entries.forEach(([k, blob]) => customPackBlobs.set(k, blob));
    customPackName = saved.packName || "Ресурспак";
    customPackCount = saved.uniquePngs || saved.entries.length;
    reloadAllExistingTiles();
  });

  window.NesteysCAD.textures = {
    TILE_SIZE,
    getBlockColorPair,
    getTileCanvas,
    preloadPalette,
    loadResourcePackZip,
    clearResourcePack,
    getVersion() {
      return version;
    },
    getStatus() {
      return {
        mode: customPackName ? "custom" : "vanilla",
        packName: customPackName,
        customCount: customPackCount
      };
    },
    subscribe(fn) {
      if (typeof fn === "function") listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
})();
