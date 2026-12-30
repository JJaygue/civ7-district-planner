import { YIELD_KEYS } from './mapConstants.js';

export const CIVILIZATIONS={"Antiquity":["Achaemenid Persian","Aksumite","Assyrian","Babylonian","Carthaginian","Egyptian","Gallic","Greek","Han","Heian","Khmer","Mauryan","Maya","Mississippian","Roman","Silla","Tongan"],"Exploration":["Abbasid","Bulgarian","Chola","English","Goryeo","Hawaiian","Icelandic","Incan","Majapahit","Ming","Mongolian","Norman","Pirate","Sengoku","Shawnee","Songhai","Spanish","Vietnamese"],"Modern":["American","British","Bugandan","French Imperial","Joseon","Meiji Japanese","Mexican","Mughal","Nepalese","Ottoman","Prussian","Qajar","Qing","Russian","Siamese"]};;
export const ADJACENCY_SOURCE_FIELDS={
  coast:"coast",river:"navigableRiver",minor_river:"minorRiver",mountain:"mountain",
  natural_wonder:"naturalWonder",built_wonder:"builtWonder",resource:"resource",
  fish:"fish",desert:"desert",vegetation:"vegetation",lake:"lake",palace:"palace",
  fortification:"fortificationBuilding",
  quarter:"quarter",district:"district",
  Culture:"cultureBuilding",Happiness:"happinessBuilding",Science:"scienceBuilding",
  Gold:"goldBuilding",Food:"foodBuilding",Production:"productionBuilding",
  Military:"militaryBuilding",Fortification:"fortificationBuilding"
};
export const ADJACENCY_SOURCE_LABELS={
  coast:"Coast",river:"Navigable River",minor_river:"Minor River",mountain:"Mountain",
  natural_wonder:"Natural Wonder",built_wonder:"Wonder",resource:"Resource",fish:"Fish",
  desert:"Desert",vegetation:"Vegetation",lake:"Lake",palace:"Palace",
  quarter:"Quarter",district:"District",
  Culture:"Culture Building",Happiness:"Happiness Building",Science:"Science Building",
  Gold:"Gold Building",Food:"Food Building",Production:"Production Building",
  Military:"Military Building",Fortification:"Fortification",fortification:"Fortification"
};
export const STRATEGY_LEADERS=[
  {name:"Ada Lovelace",attributes:["Scientific","Cultural"],yieldWeights:{Science:1.3}},
  {name:"Alexander the Great",attributes:["Militaristic","Cultural"]},
  {name:"Amina",attributes:["Economic","Militaristic"]},
  {name:"Ashoka (Renunciante)",attributes:["Diplomatic","Expansionist"],yieldWeights:{Happiness:1.35},selfTileBonus:[{target:"all",condition:"adj_free_or_rural",yields:{Influence:0.25}}]},
  {name:"Ashoka (Conquistador)",attributes:["Diplomatic","Militaristic"],yieldWeights:{Happiness:1.35}},
  {name:"Augustus",attributes:["Cultural","Expansionist"]},
  {name:"Benjamin Franklin",attributes:["Scientific","Diplomatic"],yieldWeights:{Production:1.1,Science:1.1}},
  {name:"Catherine the Great",attributes:["Cultural","Scientific"]},
  {name:"Charlemagne",attributes:["Militaristic","Scientific"],extraAdj:[
    {target:"Military",source:"fortification",yield:"Happiness",value:1},
    {target:"Science",source:"fortification",yield:"Happiness",value:1}
  ]},
  {name:"Confucius",attributes:["Expansionist","Scientific"],yieldWeights:{Science:1.25},specialistConcentration:0.7},
  {name:"Edward Teach",attributes:["Economic","Militaristic"]},
  {name:"Elizabeth I",attributes:["Cultural","Economic"]},
  {name:"Friedrich (Baroque)",attributes:["Cultural","Militaristic"]},
  {name:"Friedrich (Oblique)",attributes:["Scientific","Militaristic"]},
  {name:"Genghis Khan",attributes:["Militaristic","Expansionist"]},
  {name:"George Washington",attributes:["Diplomatic","Expansionist"]},
  {name:"Gilgamesh",attributes:["Militaristic","Diplomatic"]},
  {name:"Harriet Tubman",attributes:["Militaristic","Diplomatic"]},
  {name:"Hatshepsut",attributes:["Economic","Cultural"]},
  {name:"Himiko (Suma Sacerdotisa)",attributes:["Cultural","Diplomatic"],yieldWeights:{Culture:1.25,Happiness:1.2,Science:0.85}},
  {name:"Himiko (Reina de Wa)",attributes:["Diplomatic","Scientific"]},
  {name:"Ibn Battuta",attributes:["Wildcard"]},
  {name:"Isabella",attributes:["Economic","Expansionist"]},
  {name:"José Rizal",attributes:["Cultural","Diplomatic"]},
  {name:"Lafayette",attributes:["Diplomatic","Cultural"]},
  {name:"Lakshmibai",attributes:["Diplomatic","Militaristic"]},
  {name:"Machiavelli",attributes:["Diplomatic","Economic"]},
  {name:"Napoleon (Emperor)",attributes:["Diplomatic","Economic"]},
  {name:"Napoleon (Revolutionary)",attributes:["Cultural","Militaristic"]},
  {name:"Pachacuti",attributes:["Expansionist","Economic"],extraAdj:[{target:"all",source:"mountain",yield:"Food",value:1}],mountainSpecialist:true,specialistConcentration:0.35},
  {name:"Sayyida al Hurra",attributes:["Diplomatic","Militaristic"]},
  {name:"Simón Bolívar",attributes:["Expansionist","Militaristic"]},
  {name:"Tecumseh",attributes:["Diplomatic","Militaristic"]},
  {name:"Toyotomi Hideyoshi",attributes:["Militaristic","Cultural"]},
  {name:"Trung Trac",attributes:["Militaristic","Scientific"]},
  {name:"Xerxes (Achaemenid)",attributes:["Cultural","Economic"],quarterBonus:[{requiresRole:"any",condition:"unique",yields:{Culture:0.5}}]},
  {name:"Xerxes (King of Kings)",attributes:["Economic","Militaristic"]},
  {name:"Yi Sun-sin",attributes:["Scientific","Militaristic"]}
];
export const STRATEGY_ATTRIBUTE_WEIGHTS={
  Scientific:{Science:1.05},Cultural:{Culture:1.05},Economic:{Gold:1.05,Production:1.05},
  Diplomatic:{Influence:1.05,Happiness:1.05},Expansionist:{Food:1.05,Production:1.05},
  Militaristic:{Production:1.05},Wildcard:{Science:1.05,Culture:1.05,Gold:1.05,Food:1.05,Happiness:1.05,Production:1.05,Influence:1.05}
};
export const STRATEGY_CIVILIZATION_RULES={
  Egyptian:{selfTileBonus:[{target:"all",condition:"on_river",yields:{Production:2}}]},
  Mississippian:{extraAdj:[{target:"all",source:"resource",yield:"Food",value:1}]},
  Maya:{palaceBonus:[{source:"vegetation",yields:{Science:0.5}}]},
  Khmer:{selfTileBonus:[{target:"all",condition:"on_river",yields:{Food:0.25}}]},
  Roman:{selfTileBonus:[{target:"all",condition:"any",yields:{Culture:1},onlyCapital:true}]},
  Majapahit:{extraAdj:[{target:"Culture",source:"coast",yield:"Culture",value:1}],coastalSpecialist:true},
  Sengoku:{disabledAdj:[{role:"Culture",source:"mountain"},{role:"Science",source:"resource"}]},
  English:{yieldWeights:{Gold:1.15,Culture:1.15}},
  Russian:{quarterBonus:[{requiresRole:"any",yields:{Culture:1}}]},
  Mughal:{yieldWeights:{Gold:1.75,Science:0.75,Culture:0.75,Production:0.75,Happiness:0.75,Influence:0.75,Food:1}},
  "Meiji Japanese":{overbuildIncentive:1},
  Joseon:{capitalSpecialistConcentration:0.6}
};
export function strategyExtra(target,source,yieldName,value){
  return {target,source,yield:yieldName,value};
}
export function strategySelf(target,condition,yields,onlyCapital=false){
  return {target,condition,yields,...(onlyCapital?{onlyCapital:true}:{})};
}
export function strategyQuarter(requiresRole,yields,condition="any"){
  return {requiresRole,condition,yields};
}
export function strategyOption(id,name,category,effect){
  return {id,name,category,...effect};
}
export const STRATEGY_OPTIONS=[
  strategyOption("shell-tempered-pottery-i","Shell-Tempered Pottery I","adjacency",{extraAdj:[
    strategyExtra("Food","resource","Gold",1),strategyExtra("Gold","resource","Gold",1),
    strategyExtra("warehouse_food","resource","Gold",1),strategyExtra("warehouse_prod","resource","Gold",1)
  ]}),
  strategyOption("shell-tempered-pottery-ii","Shell-Tempered Pottery II","adjacency",{extraAdj:[strategyExtra("all","resource","Gold",1)]}),
  strategyOption("ammi-ditanas-hymn","Ammi-ditāna's Hymn","adjacency",{extraAdj:[strategyExtra("all","Happiness","Happiness",1)]}),
  strategyOption("ugarum","Ugārum","quarter",{quarterBonus:[strategyQuarter("any",{Food:1},"any_capital")]}),
  strategyOption("xiu-taixue","Xiu Taixue","adjacency",{extraAdj:[strategyExtra("Science","quarter","Science",1)]}),
  strategyOption("akhet-i","Akhet I","adjacency",{extraAdj:[strategyExtra("all","river","Food",2)]}),
  strategyOption("akhet-ii","Akhet II","adjacency",{extraAdj:[strategyExtra("all","river","Food",3)]}),
  strategyOption("kemet-i","Kemet I","adjacency",{extraAdj:[strategyExtra("all","river","Culture",2)]}),
  strategyOption("kemet-ii","Kemet II","adjacency",{extraAdj:[strategyExtra("all","river","Culture",3)]}),
  strategyOption("milpa-i","Milpa I","terrain",{selfTileBonus:[strategySelf("Science","on_vegetation",{Science:2})]}),
  strategyOption("milpa-ii","Milpa II","terrain",{selfTileBonus:[strategySelf("Happiness","on_vegetation",{Science:2})]}),
  strategyOption("city-of-peace-i","City of Peace I","adjacency",{extraAdj:[strategyExtra("all","palace","Science",1)]}),
  strategyOption("city-of-peace-ii","City of Peace II","adjacency",{extraAdj:[strategyExtra("all","palace","Science",1)]}),
  strategyOption("rasool-i","Rasool I","adjacency",{extraAdj:[strategyExtra("all","palace","Happiness",1)]}),
  strategyOption("rasool-ii","Rasool II","adjacency",{extraAdj:[strategyExtra("all","palace","Happiness",1)]}),
  strategyOption("familia-regis","Familia Regis","quarter",{palaceBonus:[{source:"fortification",yields:{Happiness:1}}]}),
  strategyOption("tirakuna-i","Tirakuna I","adjacency",{extraAdj:[
    strategyExtra("Food","mountain","own",1),strategyExtra("Gold","mountain","own",1)
  ]}),
  strategyOption("tirakuna-ii","Tirakuna II","adjacency",{extraAdj:[
    strategyExtra("Food","mountain","own",1),strategyExtra("Gold","mountain","own",1)
  ]}),
  strategyOption("sagarmatha","Sagarmatha","adjacency",{extraAdj:[
    strategyExtra("Food","mountain","own",1),strategyExtra("Science","mountain","own",1)
  ]}),
  strategyOption("shusei-kokubo-ii","Shusei Kokubō II","adjacency",{extraAdj:[
    strategyExtra("Science","coast","own",1),strategyExtra("Military","coast","own",1)
  ]}),
  strategyOption("interlacustrine-i","Interlacustrine I","adjacency",{extraAdj:[strategyExtra("all","lake","own",1)]}),
  strategyOption("interlacustrine-ii","Interlacustrine II","adjacency",{extraAdj:[strategyExtra("all","lake","all_own",1)]}),
  strategyOption("ebika-i","Ebika I","terrain",{selfTileBonus:[strategySelf("all","on_or_adj_lake",{Culture:1,Food:1})]}),
  strategyOption("ebika-ii","Ebika II","terrain",{selfTileBonus:[strategySelf("all","on_or_adj_lake",{Culture:2,Food:2})]}),
  strategyOption("hokulea-i","Hōkūle'a I","terrain",{selfTileBonus:[strategySelf("all","adj_coast",{Culture:1})]}),
  strategyOption("hokulea-ii","Hōkūle'a II","terrain",{selfTileBonus:[strategySelf("all","adj_coast",{Culture:2})]}),
  strategyOption("corregidor-i","Corregidor I","terrain",{selfTileBonus:[strategySelf("all","on_or_adj_coast",{Gold:2})]}),
  strategyOption("corregidor-ii","Corregidor II","terrain",{selfTileBonus:[strategySelf("all","on_or_adj_coast",{Gold:2})]}),
  strategyOption("brethren-coast-i","Brethren of the Coast I","terrain",{selfTileBonus:[
    strategySelf("all","on_or_adj_coast",{Production:2}),strategySelf("all","not_on_or_adj_coast",{Happiness:-1})
  ]}),
  strategyOption("brethren-coast-ii","Brethren of the Coast II","terrain",{selfTileBonus:[
    strategySelf("all","on_or_adj_coast",{Production:3}),strategySelf("all","not_on_or_adj_coast",{Happiness:-2})
  ]}),
  strategyOption("subak-i","Subak I","quarter",{quarterBonus:[strategyQuarter("any",{Food:2},"on_or_adj_coast")]}),
  strategyOption("subak-ii","Subak II","quarter",{quarterBonus:[strategyQuarter("any",{Food:4},"on_or_adj_coast")]}),
  strategyOption("negarakertagama-ii","Negarakertagama II","quarter",{quarterBonus:[strategyQuarter("any",{Culture:4},"on_or_adj_coast")]}),
  strategyOption("royal-society-i","Royal Society I","terrain",{selfTileBonus:[
    strategySelf("Culture","adj_coast",{Science:1}),strategySelf("Science","adj_coast",{Culture:1})
  ]}),
  strategyOption("royal-society-ii","Royal Society II","terrain",{selfTileBonus:[
    strategySelf("Culture","adj_coast",{Science:2}),strategySelf("Science","adj_coast",{Culture:2})
  ]}),
  strategyOption("reidi-gudanna","Reiði Guðanna","adjacency",{extraAdj:[
    strategyExtra("all","natural_wonder","Culture",1),strategyExtra("all","natural_wonder","Production",1)
  ]}),
  strategyOption("classical-revival","Classical Revival","adjacency",{extraAdj:[strategyExtra("all","built_wonder","Happiness",1)]}),
  strategyOption("municipal-charters","Municipal Charters","adjacency",{extraAdj:[strategyExtra("warehouse_food","district","Food",1)]}),
  strategyOption("developmentalism","Developmentalism","adjacency",{extraAdj:[strategyExtra("warehouse_prod","district","Production",1)]}),
  strategyOption("sedef-kakma-i","Sedef Kakma I","quarter",{quarterBonus:[
    strategyQuarter("Happiness",{Culture:3}),strategyQuarter("Culture",{Happiness:3})
  ]}),
  strategyOption("sedef-kakma-ii","Sedef Kakma II","quarter",{quarterBonus:[
    strategyQuarter("Happiness",{Culture:5}),strategyQuarter("Culture",{Happiness:5})
  ]}),
  strategyOption("rationalism","Rationalism","specialist",{yieldWeights:{Gold:1.15,Science:1.15}}),
  strategyOption("religious-orders","Religious Orders","specialist",{yieldWeights:{Culture:1.15,Happiness:1.15}}),
  strategyOption("zapadnichestvo","Západnichestvo","specialist",{yieldWeights:{Science:1.15,Culture:0.85}}),
  strategyOption("commune","Commune","specialist",{overbuildIncentive:0.5}),
  strategyOption("alchemy","Alchemy","specialist",{overbuildIncentive:0.5}),
  strategyOption("civil-engineering","Civil Engineering","specialist",{overbuildIncentive:0.5})
];
export const STRATEGY_BUILT_WONDERS=[
  strategyOption("colosseum","Colosseum","quarter",{era:"Antiquity",asset:"colosseum",bonusLabel:"+2 Happiness per Quarter",quarterBonus:[strategyQuarter("any",{Happiness:2})]}),
  strategyOption("pyramid-of-the-sun","Pyramid of the Sun","quarter",{era:"Antiquity",asset:"pyramid_of_the_sun",bonusLabel:"+2 Culture per Quarter",quarterBonus:[strategyQuarter("any",{Culture:2})]}),
  strategyOption("borobudur","Borobudur","quarter",{era:"Exploration",asset:"borobudur",bonusLabel:"+2 Food and Happiness per Quarter",quarterBonus:[strategyQuarter("any",{Food:2,Happiness:2})]}),
  strategyOption("eiffel-tower","Eiffel Tower","quarter",{era:"Modern",asset:"eiffel_tower",bonusLabel:"+2 Culture and Happiness per Quarter",quarterBonus:[strategyQuarter("any",{Culture:2,Happiness:2})]}),
  strategyOption("pyramids","Pyramids","terrain",{era:"Antiquity",asset:"pyramids",bonusLabel:"+1 Gold and Production on Rivers",selfTileBonus:[strategySelf("all","on_river_or_minor_river",{Gold:1,Production:1})]}),
  strategyOption("petra","Petra","terrain",{era:"Antiquity",asset:"petra",bonusLabel:"+1 Gold and Production on Desert",selfTileBonus:[strategySelf("all","on_desert",{Gold:1,Production:1})]}),
  strategyOption("brihadisvara","Temple of Brihadisvara","adjacency",{era:"Exploration",asset:"brihadeeswarar_temple",bonusLabel:"+1 Happiness per Navigable River",extraAdj:[strategyExtra("with_adj","river","Happiness",1)]}),
  strategyOption("angkor-wat-eram","Angkor Wat / Eram Garden","specialist",{era:"Exploration",asset:"angkor_wat",bonusLabel:"+45% Specialist Concentration",specialistConcentration:0.45}),
  strategyOption("machu-pikchu","Machu Pikchu","adjacency",{era:"Exploration",asset:"machu_pikchu",bonusLabel:"+1 Culture and Gold per Wonder",extraAdj:[
    strategyExtra("all","built_wonder","Culture",1),strategyExtra("all","built_wonder","Gold",1)
  ],mountainWonder:true})
];
export const STRATEGY_NATURAL_WONDERS={
  generic:{},
  Hoerikwaggo:{quarterBonus:[strategyQuarter("any",{Happiness:2},"adj_natural_wonder")]},
  Iguazu:{extraAdj:[strategyExtra("all","natural_wonder","Production",2)]},
  Redwood:{selfTileBonus:[strategySelf("all","on_vegetation",{Culture:1,Science:1})]},
  Bermuda:{selfTileBonus:[strategySelf("all","on_or_adj_coast",{Science:1})]},
  Mapua:{selfTileBonus:[strategySelf("all","adj_coast",{Culture:2})]}
};
export const DEFAULT_STRATEGY_STATE={
  leader:"",civilization:"",focus:"balanced",options:[],builtWonders:[],
  naturalWonder:"generic",specialistLevel:0
};
