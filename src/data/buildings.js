import { AGE_ORDER } from './mapConstants.js';

export const BUILDINGS=[{"name":"Academy","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+4 Science. 3 Great Work slots.","adjacency":"+1 Science per Wonder & Resource.","types":["Science"],"placement":"N/A"},{"name":"Altar","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+3 Happiness. Additional Pantheon benefits.","adjacency":"+1 Culture per Hawilt; +1 Science per Vegetation; +1 Happiness per Wonder, Unique Quarter or any standard terrain feature.","types":["Happiness"],"placement":"N/A. Can be built in Towns."},{"name":"Amphitheater","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+4 Culture. +10% Production toward Wonders.","adjacency":"+1 Culture per Mountain, Wonder or Natural Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Ancient Bridge","icon":null,"age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+4 Gold. Allows Land Units to cross without embarking.","adjacency":"N/A","types":["Bridge"],"placement":"Navigable River. Can be purchased in Towns."},{"name":"Ancient Walls","icon":null,"age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+100 HP to the District. Acts as a Fortified District (must be conquered to capture the Settlement).","adjacency":"N/A","types":["Fortification"],"placement":"City Center or adjacent to another Fortified District."},{"name":"Arena","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+4 Happiness.","adjacency":"+1 Happiness on Quarters; +1 Happiness per Mountain, Natural Wonder or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Barracks","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+3 Production. Spawn point for Land Units trained. +10% Production toward Land Units.","adjacency":"+1 Production per Resource or Wonder.","types":["Production","Military"],"placement":"N/A"},{"name":"Bath","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+4 Food. +10% Growth Rate.","adjacency":"+1 Food per Coast, Navigable River or Wonder.","types":["Food"],"placement":"River"},{"name":"Blacksmith","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+4 Production.","adjacency":"+1 Production on Quarters; +1 Production per Resource or Wonder.","types":["Production"],"placement":"N/A"},{"name":"Brickyard","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+1 Production.","adjacency":"+1 Production on Clay Pits, Mines and Quarries.","types":["Production Warehouse"],"placement":"N/A"},{"name":"City Hall","icon":null,"age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+3 Food per Age; +3 Happiness per Age; +3 Production per Age (only in a City).","adjacency":"N/A","types":["Central"],"placement":"N/A"},{"name":"Fishing Quay","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+1 Food.","adjacency":"+1 Food on Fishing Boats.","types":["Food Warehouse"],"placement":"Coast, Lake, Navigable River."},{"name":"Garden","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+3 Food; +2 Happiness.","adjacency":"+1 Food per Coast, Navigable River or Wonder.","types":["Food","Happiness"],"placement":"N/A"},{"name":"Granary","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+1 Food.","adjacency":"+1 Food on Farms, Pastures and Plantations.","types":["Food Warehouse"],"placement":"N/A"},{"name":"Harbor","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+1 Production.","adjacency":"+1 Production on Fishing Boats.","types":["Production Warehouse"],"placement":"Coast, Lake, Navigable River."},{"name":"Library","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+3 Science. 2 Great Work slots.","adjacency":"+1 Science per Resource or Wonder.","types":["Science"],"placement":"N/A"},{"name":"Lighthouse","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+4 Gold. 2 Resource slots.","adjacency":"+1 Gold per Coast, Navigable River or Wonder.","types":["Gold"],"placement":"Coast"},{"name":"Market","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+3 Gold. 1 Resource slot.","adjacency":"+1 Gold per Coast, Navigable River or Wonder.","types":["Gold"],"placement":"N/A"},{"name":"Monument","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+3 Culture; +2 Influence.","adjacency":"+1 Culture per Mountain, Natural Wonder or Wonder.","types":["Culture","Diplomacy"],"placement":"N/A"},{"name":"Palace","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+5 Food per Age; +5 Production per Age; +5 Happiness per Age.","adjacency":"+1 Science and Culture per Quarter.","types":["Central"],"placement":"N/A"},{"name":"Saw Pit","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+1 Production.","adjacency":"+1 Production on Camps and Woodcutters.","types":["Production Warehouse"],"placement":"N/A"},{"name":"Villa","age":"Antiquity","category":"Standard","uniqueTo":null,"effects":"+3 Influence; +3 Happiness.","adjacency":"+1 Happiness per Mountain, Natural Wonder or Wonder.","types":["Happiness","Diplomacy"],"placement":"N/A"},{"name":"Citadel","age":"Antiquity","category":"Unique","uniqueTo":"Assyrian","effects":"+3 Production. Acts as a Fortified District (must be conquered to capture the Settlement).","adjacency":"+2 Happiness if built on a Flat tile; +1 Production per Wonder.","types":["Production","Fortification"],"placement":"N/A"},{"name":"Royal Library","age":"Antiquity","category":"Unique","uniqueTo":"Assyrian","effects":"+3 Science. 2 Great Work slots.","adjacency":"+1 Happiness per River; +1 Science per Wonder.","types":["Science"],"placement":"N/A"},{"name":"Cothon","age":"Antiquity","category":"Unique","uniqueTo":"Carthaginian","effects":"+2 Production.","adjacency":"+1 Production per Coastal or Navigable River Tile; +1 Production per Wonder.","types":["Production","Water"],"placement":"Coast"},{"name":"Dockyard","age":"Antiquity","category":"Unique","uniqueTo":"Carthaginian","effects":"+2 Gold.","adjacency":"+1 Food per District, Resource or Wonder.","types":["Gold","Water"],"placement":"Coast"},{"name":"Mastaba","age":"Antiquity","category":"Unique","uniqueTo":"Egyptian","effects":"+3 Culture.","adjacency":"+1 Gold per Desert or Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Mortuary Temple","age":"Antiquity","category":"Unique","uniqueTo":"Egyptian","effects":"+3 Gold.","adjacency":"+1 Happiness per Navigable River or Wonder.","types":["Gold"],"placement":"N/A"},{"name":"Goben","age":"Antiquity","category":"Unique","uniqueTo":"Gallic","effects":"+2 Happiness. +15% Production and Gold when training or producing Military Units on Rough Terrain. Turns the District into a Fortified District.","adjacency":"+2 Production per tile owned by another Civilization; +1 Production per Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Parthenon (Coligny Quinquennium)","age":"Antiquity","category":"Unique","uniqueTo":"Gallic","effects":"+2 Happiness. Turns the District into a Fortified District.","adjacency":"+1 Culture per Breathtaking tile or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Odeon","age":"Antiquity","category":"Unique","uniqueTo":"Greek","effects":"+3 Happiness.","adjacency":"+1 Culture per Quarters or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Parthenon (Agoge)","age":"Antiquity","category":"Unique","uniqueTo":"Greek","effects":"+3 Culture. +2 Influence if placed on Rough Terrain.","adjacency":"+1 Culture per Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Dharamshala","age":"Antiquity","category":"Unique","uniqueTo":"Mauryan","effects":"+3 Happiness.","adjacency":"+1 Science per Quarters or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Vihara","age":"Antiquity","category":"Unique","uniqueTo":"Mauryan","effects":"+3 Happiness.","adjacency":"+1 Culture per Mountain or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Jalaw","age":"Antiquity","category":"Unique","uniqueTo":"Maya","effects":"+3 Happiness.","adjacency":"+1 Culture per Quarters or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"K'uh Nah","age":"Antiquity","category":"Unique","uniqueTo":"Maya","effects":"+3 Science. +2 additional Science if placed on Vegetation.","adjacency":"+1 Science per Wonder.","types":["Science"],"placement":"N/A"},{"name":"Basilica","age":"Antiquity","category":"Unique","uniqueTo":"Roman","effects":"+3 Influence.","adjacency":"+1 Gold per Culture Building or Wonder.","types":["Diplomacy"],"placement":"N/A"},{"name":"Temple of Jupiter","age":"Antiquity","category":"Unique","uniqueTo":"Roman","effects":"+3 Happiness.","adjacency":"+1 Culture per Happiness Building or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Lecture Hall","age":"Antiquity","category":"Unique","uniqueTo":"Silla","effects":"+3 Culture. +1 Resource Capacity if built on Rough Terrain.","adjacency":"+1 Culture per Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Pagoda","age":"Antiquity","category":"Unique","uniqueTo":"Silla","effects":"+3 Happiness.","adjacency":"+1 Influence per Mountain tile, Natural Wonder or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Langi","age":"Antiquity","category":"Unique","uniqueTo":"Tongan","effects":"+3 Culture.","adjacency":"+1 Food per Resource or Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Vaikaukau","age":"Antiquity","category":"Unique","uniqueTo":"Tongan","effects":"+3 Happiness.","adjacency":"+1 Culture per Coastal tile or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Armorer","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+8 Production. Spawn point for Military Units trained. +10% Production toward Land Units.","adjacency":"+1 Production per Resource (+2 Production for Iron and Horses) or Wonder.","types":["Production","Military"],"placement":"N/A"},{"name":"Bank","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+8 Gold.","adjacency":"+1 Gold on Quarters; +1 Gold per Coast, Navigable River or Wonder.","types":["Gold"],"placement":"N/A"},{"name":"Bazaar","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+6 Gold. 1 Resource slot.","adjacency":"+1 Gold per Coast, Navigable River or Wonder.","types":["Gold"],"placement":"N/A"},{"name":"Dungeon","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+6 Production; +4 Influence.","adjacency":"+1 Production per Resource and Wonder.","types":["Production","Diplomacy"],"placement":"N/A"},{"name":"Gristmill","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+4 Food.","adjacency":"+1 Food on Farms, Pastures and Plantations.","types":["Food Warehouse"],"placement":"River"},{"name":"Guildhall","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+6 Influence; +6 Gold.","adjacency":"+1 Gold per Coast, Navigable River or Wonder.","types":["Gold","Diplomacy"],"placement":"N/A"},{"name":"Hospital","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+8 Food. +15% Growth Rate.","adjacency":"+1 Food per Coast, Navigable River or Wonder.","types":["Food"],"placement":"N/A"},{"name":"Inn","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+6 Food; +4 Happiness.","adjacency":"+1 Food per Coast, Navigable River or Wonder.","types":["Food","Happiness"],"placement":"N/A"},{"name":"Kiln","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+6 Culture. +10% Production toward Wonders.","adjacency":"+1 Culture per Mountain, Natural Wonder or Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Medieval Bridge","icon":null,"age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+4 Gold. Allows Land Units to cross Navigable Rivers without embarking.","adjacency":"N/A","types":["Bridge"],"placement":"Navigable River. Can be purchased in Towns."},{"name":"Medieval Walls","icon":null,"age":"Exploration","category":"Standard","uniqueTo":null,"effects":"Adds 100 HP to the District. Acts as a Fortified District (must be conquered to capture the Settlement).","adjacency":"N/A","types":["Fortification"],"placement":"City Center or adjacent to another Fortified District."},{"name":"Menagerie","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+8 Happiness.","adjacency":"+1 Happiness on Camps and Pastures; +1 Happiness per Mountain, Natural Wonder or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Observatory","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+6 Science.","adjacency":"+1 Science per Resource, Wonder or Mountain.","types":["Science"],"placement":"N/A"},{"name":"Pavilion","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+8 Culture.","adjacency":"+1 Happiness on Quarters; +1 Culture per Mountain, Natural Wonder or Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Sawmill","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+3 Production.","adjacency":"+1 Production on Camps and Woodcutters.","types":["Production Warehouse"],"placement":"River"},{"name":"Shipyard","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+8 Production. +10% Production toward Naval Units. Spawn point for Naval Units trained.","adjacency":"+1 Production per Resource (+2 Production for Hardwood and Niter) or Wonder.","types":["Production","Military"],"placement":"Coast or Navigable River"},{"name":"Stonecutter","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+3 Production.","adjacency":"+1 Production on Mines and Quarries.","types":["Production Warehouse"],"placement":"N/A"},{"name":"Temple","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+6 Happiness. 1 Great Work slot. Allows training Missionaries in this Settlement.","adjacency":"+1 Happiness per Mountain, Natural Wonder or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"University","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+8 Science.","adjacency":"+1 Science on Quarters; +1 Science per Resource or Wonder.","types":["Science"],"placement":"N/A"},{"name":"Wharf","age":"Exploration","category":"Standard","uniqueTo":null,"effects":"+6 Food. 2 Resource slots.","adjacency":"N/A","types":["Food"],"placement":"Coast or Navigable River"},{"name":"Mosque","age":"Exploration","category":"Unique","uniqueTo":"Abbasid","effects":"+6 Happiness. Unlocks the ability to found a Religion.","adjacency":"+1 Culture per Happiness Building or Wonder; +1 Happiness per Culture Building or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Madrasa","age":"Exploration","category":"Unique","uniqueTo":"Abbasid","effects":"+6 Science.","adjacency":"+1 Science per Quarter, Science Building or Wonder.","types":["Science"],"placement":"N/A"},{"name":"Anjuvannam","age":"Exploration","category":"Unique","uniqueTo":"Chola","effects":"+6 Gold. +50% Production toward Naval Units.","adjacency":"+1 Gold per Coast, Navigable River or Wonder.","types":["Gold","Military"],"placement":"Adjacent to Coast"},{"name":"Manigramam","age":"Exploration","category":"Unique","uniqueTo":"Chola","effects":"+6 Happiness.","adjacency":"+1 Happiness per Gold Building or Wonder; +1 Gold per Wonder.","types":["Happiness"],"placement":"Adjacent to Coast"},{"name":"Chapel","age":"Exploration","category":"Unique","uniqueTo":"English","effects":"+3 Gold. 2 Great Work Slots.","adjacency":"+1 Happiness per Culture Building or Wonder.","types":["Gold"],"placement":"N/A"},{"name":"Chapter House","age":"Exploration","category":"Unique","uniqueTo":"English","effects":"+3 Culture.","adjacency":"+1 Culture per Happiness Building or Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Candi Bentar","age":"Exploration","category":"Unique","uniqueTo":"Majapahit","effects":"+6 Culture.","adjacency":"+1 Culture per Coast, Navigable River or Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Meru","age":"Exploration","category":"Unique","uniqueTo":"Majapahit","effects":"+6 Happiness.","adjacency":"+2 Happiness per Natural Wonder; +1 Happiness per Mountain or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Bailey","age":"Exploration","category":"Unique","uniqueTo":"Norman","effects":"+6 Culture. Acts as a Fortified District (must be conquered to capture the Settlement).","adjacency":"+1 Culture per Fortification or Wonder.","types":["Culture","Fortification"],"placement":"N/A"},{"name":"Motte","age":"Exploration","category":"Unique","uniqueTo":"Norman","effects":"+6 Happiness or +10 Happiness if placed on Rough Terrain. Acts as a Fortified District (must be conquered to capture the Settlement).","adjacency":"+1 Happiness per Wonder.","types":["Happiness","Fortification"],"placement":"N/A"},{"name":"Naval Arsenal","age":"Exploration","category":"Unique","uniqueTo":"Pirate","effects":"4 Gold.","adjacency":"+1 Gold per Resource or Wonder.","types":["Gold","Water"],"placement":"Coast"},{"name":"Naval Station","age":"Exploration","category":"Unique","uniqueTo":"Pirate","effects":"5 Production.","adjacency":"+1 Production per Military Building or Gold Building, and Wonder.","types":["Production","Water"],"placement":"Coast"},{"name":"Casa de Contratación","age":"Exploration","category":"Unique","uniqueTo":"Spanish","effects":"+6 Gold.","adjacency":"+1 Gold per Navigable River, Resource or Wonder.","types":["Gold"],"placement":"Adjacent to Coast in the homelands"},{"name":"Casa Consistorial","age":"Exploration","category":"Unique","uniqueTo":"Spanish","effects":"+6 Culture.","adjacency":"+1 Culture per Quarter and Wonder.","types":["Culture"],"placement":"Adjacent to Coast in the homelands"},{"name":"Aerodrome","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+9 Production. Allows training Air Units. Spawn point for Air Units trained. Assigned Fighter Air Units have +1 Intercept Range.","adjacency":"N/A","types":["Production","Military"],"placement":"Flat Terrain. Cannot be paired with another Building."},{"name":"Cannery","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+9 Food. +10% Growth Rate.","adjacency":"+1 Food per Coast, Navigable River, Fish or Wonder.","types":["Food"],"placement":"N/A"},{"name":"City Park","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+9 Happiness.","adjacency":"+1 Happiness on Vegetation; +1 Happiness per Mountain, Natural Wonder or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Defensive Fortifications","age":"Modern","category":"Standard","uniqueTo":null,"effects":"Adds 100 HP to the District. Acts as a Fortified District (must be conquered to capture the Settlement).","adjacency":"N/A","types":["Fortification"],"placement":"City Center or adjacent to another Fortified District."},{"name":"Department Store","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+12 Happiness. 1 Resource slot.","adjacency":"+1 Happiness per Mountain, Natural Wonder or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Factory","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+12 Production. Allows assigning a type of Factory Resource in this Settlement. 1 Resource slot.","adjacency":"+1 Production per Resource or Wonder.","types":["Production","Resource"],"placement":"Settlement connected to the Capital by Railroad. Can be purchased in Towns."},{"name":"Grocer","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+4 Food.","adjacency":"+1 Food on Camps, Farms, Fishing Boats, Pastures, Plantations and uncultivated Rural tiles.","types":["Food Warehouse"],"placement":"N/A"},{"name":"Ironworks","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+4 Production.","adjacency":"+1 Production on Mines, Quarries, Woodcutters, Clay Pits and Mountains.","types":["Production Warehouse"],"placement":"N/A"},{"name":"Laboratory","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+12 Science.","adjacency":"+1 Science on Quarters; +1 Science per Resource or Wonder; +1 Happiness per Quinine.","types":["Science"],"placement":"N/A"},{"name":"Launch Pad","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+18 Science. Unlocks the Launch Satellite project.","adjacency":"N/A","types":["Science"],"placement":"Flat Terrain. Cannot be paired with another Building."},{"name":"Military Academy","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+9 Production. Grants a free Level to Commanders trained in this City. Spawn point for Military Units trained.","adjacency":"+1 Production per Resource or Wonder.","types":["Production","Military"],"placement":"N/A"},{"name":"Modern Bridge","icon":null,"age":"Modern","category":"Standard","uniqueTo":null,"effects":"+6 Gold. Allows Land Units to cross Navigable Rivers without embarking. Floods do not affect it.","adjacency":"N/A","types":["Bridge"],"placement":"Navigable River. Can be purchased in Towns."},{"name":"Museum","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+9 Culture. 3 Great Work slots.","adjacency":"+1 Culture per Mountain, Natural Wonder or Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Opera House","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+12 Culture; +6 Influence.","adjacency":"+1 Culture per Mountain, Natural Wonder or Wonder.","types":["Culture","Diplomacy"],"placement":"N/A"},{"name":"Port","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+9 Gold. 2 Resource slots. Spawn point for Naval Units trained.","adjacency":"+1 Gold per Coast, Navigable River or Wonder.","types":["Gold"],"placement":"Coast. Can be purchased in Towns."},{"name":"Radio Station","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+9 Influence; +9 Happiness.","adjacency":"+1 Happiness per Mountain, Natural Wonder or Wonder.","types":["Happiness","Diplomacy"],"placement":"N/A"},{"name":"Rail Station","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+9 Gold; +9 Production. +10% Production when training Units in Cities with Railroad. Converts Roads leading to Settlements with a Rail Station into Railroads. Allows Units to move between Settlements with a Rail Station.","adjacency":"+1 Gold per Quarter or Wonder.","types":["Gold"],"placement":"Cannot be paired with another Building. Can be purchased in Towns."},{"name":"Schoolhouse","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+9 Science.","adjacency":"+1 Science per Resource or Wonder.","types":["Science"],"placement":"N/A"},{"name":"Stock Exchange","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+12 Gold.","adjacency":"+1 Gold on Quarters; +1 Gold per Coast, Navigable River or Wonder.","types":["Gold"],"placement":"N/A"},{"name":"Tenement","age":"Modern","category":"Standard","uniqueTo":null,"effects":"+12 Food.","adjacency":"+1 Happiness on Quarters; +1 Food per Coast, Navigable River or Wonder.","types":["Food"],"placement":"N/A"},{"name":"Railyard","age":"Modern","category":"Unique","uniqueTo":"American","effects":"+9 Production.","adjacency":"+1 Production per Quarter or Wonder.","types":["Production"],"placement":"N/A"},{"name":"Steel Mill","age":"Modern","category":"Unique","uniqueTo":"American","effects":"+9 Production.","adjacency":"+1 Gold per Resource or Wonder.","types":["Production"],"placement":"N/A"},{"name":"Manufactory","age":"Modern","category":"Unique","uniqueTo":"British","effects":"+9 Production.","adjacency":"+1 Production per Resource; +1 Gold per Navigable River Tile.","types":["Production"],"placement":"N/A"},{"name":"Royal Exchange","age":"Modern","category":"Unique","uniqueTo":"British","effects":"+9 Gold.","adjacency":"+1 Gold per Quarter or Wonder.","types":["Gold"],"placement":"N/A"},{"name":"Jardin à la Française","age":"Modern","category":"Unique","uniqueTo":"French Imperial","effects":"+9 Culture.","adjacency":"+1 Happiness per Culture Building or Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Salon","age":"Modern","category":"Unique","uniqueTo":"French Imperial","effects":"+9 Happiness.","adjacency":"+1 Culture per Happiness Building or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Confucian Academy","age":"Modern","category":"Unique","uniqueTo":"Joseon","effects":"+9 Culture.","adjacency":"+1 Happiness per Mountain or Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Printing House","age":"Modern","category":"Unique","uniqueTo":"Joseon","effects":"+9 Science.","adjacency":"+1 Culture per Quarter or Wonder.","types":["Science"],"placement":"N/A"},{"name":"Jukogyo","age":"Modern","category":"Unique","uniqueTo":"Meiji Japanese","effects":"+9 Production.","adjacency":"+1 Production per Coast or Wonder.","types":["Production"],"placement":"N/A"},{"name":"Ginkō","age":"Modern","category":"Unique","uniqueTo":"Meiji Japanese","effects":"+9 Gold.","adjacency":"+1 Gold per Gold Building or Wonder.","types":["Gold"],"placement":"N/A"},{"name":"Portal de Mercaderes","age":"Modern","category":"Unique","uniqueTo":"Mexican","effects":"+9 Culture.","adjacency":"+1 Gold per Gold Building or Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Catedral","age":"Modern","category":"Unique","uniqueTo":"Mexican","effects":"+9 Happiness.","adjacency":"+1 Culture per Culture Building or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Cami","age":"Modern","category":"Unique","uniqueTo":"Ottoman","effects":"+9 Culture. 2 Artifact Slots.","adjacency":"+1 Happiness per Science Building; +1 Culture per Wonder.","types":["Culture"],"placement":"N/A"},{"name":"Hammam","age":"Modern","category":"Unique","uniqueTo":"Ottoman","effects":"+9 Happiness.","adjacency":"+1 Gold per Culture Building; +1 Happiness per Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Ghahve Khane","age":"Modern","category":"Unique","uniqueTo":"Qajar","effects":"+9 Food.","adjacency":"+1 Happiness per Gold Building or Wonder.","types":["Food"],"placement":"N/A"},{"name":"Takyeh","age":"Modern","category":"Unique","uniqueTo":"Qajar","effects":"+9 Happiness.","adjacency":"+1 Influence per Culture Building or Wonder.","types":["Happiness"],"placement":"N/A"},{"name":"Shiguan","age":"Modern","category":"Unique","uniqueTo":"Qing","effects":"+9 Science.","adjacency":"+1 Happiness per Happiness Building or Wonder.","types":["Science"],"placement":"N/A"},{"name":"Qianzhuang","age":"Modern","category":"Unique","uniqueTo":"Qing","effects":"+9 Gold.","adjacency":"+1 Gold per Gold Building or Wonder.","types":["Gold"],"placement":"N/A"}];;
BUILDINGS.find(building=>building.name==='Wharf').adjacency='+1 Food per Coast, Navigable River or Wonder.';

export const ICON_ALIASES={"Parthenon (Agoge)":"parthenon","K'uh Nah":"kuh_nah","Jardin à la Française":"jardin_a_la_francaise","Ancient Bridge":"ancient_bridge","Ancient Walls":"ancient_walls","Medieval Bridge":"medieval_bridge","Medieval Walls":"medieval_walls","Modern Bridge":"modern_bridge"};
const terrainTagRules=[
  [/\brough terrain\b/i,"ROUGH"],
  [/\bflat terrain\b|\bflat tiles?\b/i,"FLAT"],
  [/\bvegetation\b/i,"VEGETATED"],
  [/\bcoasts?\b|\bcoastal(?: tiles?)?\b/i,"COASTAL"],
  [/\bnavigable rivers?\b/i,"MARINE"],
  [/\bdesert\b/i,"DESERT"]
];;
export const BUILDING_NAME_ALIASES=new Map([['Parthenon (Coligny Quinquennium)','Nemeton']]);
for(const building of BUILDINGS){if(BUILDING_NAME_ALIASES.has(building.name))building.name=BUILDING_NAME_ALIASES.get(building.name)}
export const BUILDING_BY_NAME=new Map(BUILDINGS.map(building=>[building.name,building]));

function normalizeText(text){return String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function isWarehouse(building){return building.types.some(type=>type.includes('Warehouse'))}

export function canonicalBuildingName(name){
  return BUILDING_NAME_ALIASES.get(name)||name;
}

function inferPlacementRequirement(text){
  const placement=normalizeText(text);
  if(/\badjacent to coast\b/.test(placement))return "adj_coast";
  if(/\bflat terrain\b/.test(placement))return "flat";
  if(/\bcoasts?\b/.test(placement)&&/\blake\b/.test(placement)&&/\bnavigable rivers?\b/.test(placement)){
    return "coast_or_lake_or_river";
  }
  if(/\bcoasts?\b/.test(placement)&&/\bnavigable rivers?\b/.test(placement))return "coast_or_river";
  if(/\bnavigable rivers?\b|\brivers?\b/.test(placement))return "river";
  if(/\bcoasts?\b|\bcoastal\b/.test(placement))return "coast";
  return "any";
}

function adjacencySourcesForClause(clause){
  const sources=[];
  const add=source=>{if(!sources.includes(source))sources.push(source)};
  const naturalText=clause.replace(/\bnatural wonders?\b/gi,"");
  if(/\bmountains?\b/i.test(clause))add("mountain");
  if(/\bnatural wonders?\b/i.test(clause))add("natural_wonder");
  if(/\bwonders?\b/i.test(naturalText))add("built_wonder");
  if(/\bresources?\b/i.test(clause))add("resource");
  if(/\bfish\b/i.test(clause))add("fish");
  if(/\bdeserts?\b/i.test(clause))add("desert");
  if(/\bvegetation\b/i.test(clause))add("vegetation");
  if(/\b(?:coasts?|coastal(?: tiles?)?)\b/i.test(clause))add("coast");
  const withoutNavigable=clause.replace(/\bnavigable rivers?\b/gi,"");
  if(/\bnavigable rivers?\b/i.test(clause))add("river");
  if(/\brivers?\b/i.test(withoutNavigable)){
    add("river");
    add("minor_river");
  }
  if(/\bquarters?\b/i.test(clause))add("quarter");
  if(/\bdistricts?\b/i.test(clause))add("district");
  ["Culture","Happiness","Science","Gold","Food","Production","Military"].forEach(role=>{
    if(new RegExp("\\b"+role+" buildings?\\b","i").test(clause))add(role);
  });
  if(/\bfortifications?\b/i.test(clause))add("Fortification");
  return sources;
}

function parseAdjacencyRules(building){
  const rules=[];
  String(building.adjacencyText||"").split(";").forEach(clause=>{
    if(!/\bper\b/i.test(clause))return;
    const match=clause.match(/\+(\d+)\s+(Culture|Science|Gold|Food|Happiness|Production|Influence)\b/i);
    if(!match)return;
    const yields=[match[2][0].toUpperCase()+match[2].slice(1).toLowerCase()];
    const continuation=clause.slice(match.index+match[0].length)
      .match(/^\s*(?:and|y)\s+(Culture|Science|Gold|Food|Happiness|Production|Influence)\b/i);
    if(continuation)yields.push(continuation[1][0].toUpperCase()+continuation[1].slice(1).toLowerCase());
    adjacencySourcesForClause(clause).forEach(source=>{
      yields.forEach(yieldName=>rules.push({source,yield:yieldName,value:Number(match[1])}));
    });
  });
  return rules;
}

function selfTerrainRulesFor(building){
  const rules=[];
  const add=(source,yieldName,value,scoreValue=0)=>{
    rules.push({source,yield:yieldName,value,scoreValue});
  };
  const terrainClauses=[
    ...String(building.effects||"").split(/[.;]/),
    ...String(building.adjacency||"").split(";")
  ];
  terrainClauses.forEach(clause=>{
    const condition=clause.match(/\b(?:if|when)\s+(?:built|placed)\s+on\s+(?:a\s+)?(Rough Terrain|Vegetation|Flat tile)\b/i);
    if(!condition)return;
    const source=normalizeText(condition[1]).includes("vegetation")?"vegetation"
      :normalizeText(condition[1]).includes("flat")?"flat":"rough";
    const target=clause.match(/\bor\s+\+(\d+)\s+(?:additional\s+)?(Culture|Science|Gold|Food|Happiness|Production|Influence|Resource Capacity)\b/i)
      ||clause.match(/\+(\d+)\s+(?:additional\s+)?(Culture|Science|Gold|Food|Happiness|Production|Influence|Resource Capacity)\b/i);
    if(!target)return;
    let value=Number(target[1]);
    if(/\bor\b/i.test(clause)){
      const base=clause.match(/^\s*\+(\d+)\s+/);
      if(base)value=Math.max(0,value-Number(base[1]));
    }
    const yieldName=target[2][0].toUpperCase()+target[2].slice(1);
    add(source,yieldName,value,yieldName==="Resource Capacity"?1:0);
  });
  String(building.effects||"").split(/[.;]/).forEach(clause=>{
    if(/\bon\s+Rough Terrain\b/i.test(clause)&&/%/.test(clause)){
      add("rough","Score",1.25,1.25);
    }
  });
  return rules;
}

function initializeBuildingRules(){
  BUILDINGS.forEach(building=>{
    building.adjacencyText=String(building.adjacency||"");
    building.placementText=String(building.placement||"");
    building.placement={
      req:inferPlacementRequirement(building.placementText),
      singleSlot:/cannot be paired with another building/i.test(building.placementText)
    };
    building.defenseOnly=/city center or adjacent to another fortified district/i.test(building.placementText);
    building.adjRules=parseAdjacencyRules(building);
    building.selfTerrainRules=selfTerrainRulesFor(building);
    building.bridgeEligible=isWarehouse(building)&&building.placement.req==="any";
    building.ageless=building.category==="Unique"||isWarehouse(building)
      ||(building.placement.singleSlot&&building.adjRules.some(rule=>rule.source==="quarter"));
  });
  const uniqueGroups=new Map();
  BUILDINGS.filter(building=>building.category==="Unique").forEach(building=>{
    const key=building.age+"|"+building.uniqueTo;
    if(!uniqueGroups.has(key))uniqueGroups.set(key,[]);
    uniqueGroups.get(key).push(building);
  });
  uniqueGroups.forEach((buildings,key)=>{
    if(buildings.length!==2)return;
    const uniquePairId="unique:"+key;
    buildings.forEach((building,index)=>{
      building.uniquePairId=uniquePairId;
      building.partnerName=buildings[index===0?1:0].name;
    });
  });
}

initializeBuildingRules();
ICON_ALIASES.Nemeton=null;

export function isAgelessBuildingName(name){
  const building=BUILDING_BY_NAME.get(canonicalBuildingName(name));
  return Boolean(building&&building.ageless);
}

export function isSingleSlotBuildingName(name){
  const building=BUILDING_BY_NAME.get(canonicalBuildingName(name));
  return Boolean(building&&building.placement.singleSlot);
}

export function getUniquePairFor(buildingOrName){
  const building=typeof buildingOrName==="string"
    ?BUILDING_BY_NAME.get(canonicalBuildingName(buildingOrName))
    :buildingOrName;
  if(!building||!building.uniquePairId||!building.partnerName)return null;
  const partner=BUILDING_BY_NAME.get(building.partnerName);
  return partner?{id:building.uniquePairId,civ:building.uniqueTo,era:building.age,building,partner}:null;
}
export function buildingRecordFromCatalog(building){
  if(!building)return null;
  return {
    name: building.name,
    age: building.age,
    isAgeless: isAgelessBuildingName(building.name),
    singleSlot: isSingleSlotBuildingName(building.name)
  };
}
export function legacyClusterBuildingNames(clusterId){
  const map={
    "ant-mountain":["Arena","Villa","Monument","Amphitheater"],
    "ant-resource":["Barracks","Library","Academy","Blacksmith"],
    "ant-coast-land":["Garden","Market"],
    "ant-bath":["Bath"],
    "ant-lighthouse":["Lighthouse"],
    "ant-wh-marine":["Fishing Quay","Harbor"],
    "ant-wh-land":["Brickyard","Saw Pit","Granary"],
    "ant-altar":["Altar"],
    "exp-coast-land":["Bazaar","Inn","Hospital","Bank","Guildhall"],
    "exp-resource":["Armorer","Dungeon","University","Observatory"],
    "exp-mountain":["Kiln","Pavilion","Menagerie","Temple"],
    "exp-coast-tile":["Shipyard","Wharf"],
    "exp-wh-river":["Gristmill","Sawmill"],
    "exp-wh-land":["Stonecutter"],
    "mod-mountain":["Radio Station","City Park","Department Store","Museum","Opera House"],
    "mod-resource":["Factory","Military Academy","Laboratory","Schoolhouse"],
    "mod-coast-land":["Tenement","Cannery","Stock Exchange"],
    "mod-port":["Port"],
    "mod-wh-land":["Grocer","Ironworks"],
    "mod-rail":["Rail Station"],
    "mod-flat-standalone":["Aerodrome","Launch Pad"]
  };
  if(map[clusterId])return map[clusterId];
  if(clusterId&&clusterId.indexOf("unique-")===0){
    const civ=clusterId.slice(7);
    return BUILDINGS.filter(building=>building.category==="Unique"&&building.uniqueTo===civ).map(building=>building.name);
  }
  return [];
}
export function buildingAgeStatus(record,currentAge='Antiquity'){if(!record)return 'none';if(isAgelessBuildingName(record.name))return 'ageless';const diff=(AGE_ORDER[currentAge]??0)-(AGE_ORDER[record.age]??0);if(diff>0)return 'obsolete';if(diff<0)return 'future';return 'current'}
