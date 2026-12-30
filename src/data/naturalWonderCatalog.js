const strategicWonders = [
  { id: "hoerikwaggo", name: "Hoerikwaggo", strategyWonder: "Hoerikwaggo", effect: "+2 Happiness per Quarter adjacent to a Natural Wonder" },
  { id: "iguazu_falls", name: "Cataracts of Iguazu", strategyWonder: "Iguazu", effect: "+2 Production per Natural Wonder adjacency" },
  { id: "redwood_forest", name: "Redwood Forest", strategyWonder: "Redwood", effect: "+1 Culture and Science on Vegetation" },
  { id: "bermuda_triangle", name: "Bermuda Triangle", strategyWonder: "Bermuda", effect: "+1 Science on or adjacent to Coast" },
  { id: "mapua_a_vaea_geysers", name: "Mapu'a 'A Vaea Geysers", strategyWonder: "Mapua", effect: "+2 Culture adjacent to Coast" }
];

export const NATURAL_WONDERS = Object.freeze([
  ...strategicWonders,
  { id: "grand_canyon", name: "Grand Canyon" },
  { id: "great_barrier_reef", name: "Great Barrier Reef" },
  { id: "great_blue_hole", name: "Great Blue Hole" },
  { id: "gullfoss", name: "Gullfoss" },
  { id: "hoo_do", name: "Hoo Doo" },
  { id: "ice", name: "Ice" },
  { id: "machapuchare", name: "Machapuchare" },
  { id: "mount_everest", name: "Mount Everest" },
  { id: "mount_fuji", name: "Mount Fuji" },
  { id: "mount_kilimanjaro", name: "Mount Kilimanjaro" },
  { id: "nachi_falls", name: "Nachi Falls" },
  { id: "seongsan_ilchulbong", name: "Seongsan Ilchulbong" },
  { id: "thera", name: "Thera" },
  { id: "torres_del_paine", name: "Torres del Paine" },
  { id: "uluru", name: "Uluru" },
  { id: "valley_of_flowers", name: "Valley of Flowers" },
  { id: "vihren", name: "Vihren" },
  { id: "vinicunca", name: "Vinicunca" },
  { id: "zhangjiajie", name: "Zhangjiajie" },
  { id: null, name: "Generic Natural Wonder" }
]);

export const NATURAL_WONDER_BY_ID = new Map(
  NATURAL_WONDERS.filter(wonder => wonder.id).map(wonder => [wonder.id, wonder])
);

export function naturalWonderAsset(id) {
  return "assets/naturalwonders/" + (NATURAL_WONDER_BY_ID.has(id) ? id : "natural_wonder") + ".webp";
}
