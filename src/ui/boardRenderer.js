import { BUILD_RADIUS, HEX_SIZE } from "../data/mapConstants.js";
import { allHexCoords, axialToPixel, hexDistance, hexKey, hexPolygonPoints } from "../engine/hexGrid.js";
import { isWonderSelection, specialWonderAsset } from "./plannerTools.js";
import { getMinorRiverAutoTile } from "./riverAutoTile.js";
import { NATURAL_WONDER_BY_ID, naturalWonderAsset } from "../data/naturalWonderCatalog.js";

export function createBoardRenderer(dependencies){
  const {BUILDING_BY_NAME,activeEra,adjacencyFallbackSvg,domRefs,evaluateHexForBuilding,evaluateHexForWonder,fallbackSvg,findAllPlacedWonders,getOptimalHexKeys,getTileBuildings,getTileData,iconUrl,lakeTerrainFallbackSvg,renderDistrictPicker,safeAttrJsString,tileEraStatus,tileFillColor,getActiveBuildingName,getSelectedHexKey,escapeHtml,buildingAgeStatus,getIsCapital,getActiveBrush,isBuildingsMode}=dependencies;
function renderHexMap(){
  const svg=domRefs.get("hexSvg");
  const age=activeEra();
  const optimalSet=getOptimalHexKeys(4);
  const placedWonders=findAllPlacedWonders();
  const wonderIndexMap=new Map(placedWonders.map((w, idx)=>[w.key, idx + 1]));
  const parts=[
    '<defs><clipPath id="hex-clip"><polygon points="'+hexPolygonPoints(0, 0, HEX_SIZE)+'"></polygon></clipPath></defs>'
  ];

  allHexCoords().forEach(({q, r})=>{
    const key=hexKey(q, r);
    const {x, y}=axialToPixel(q, r);
    const tile=getTileData(q, r);
    const riverAutoTile=tile.type==="minor_river"?getMinorRiverAutoTile(q,r,getTileData):null;
    const eraStatus=tileEraStatus(tile, age);
    let ev;
    if(isWonderSelection(getActiveBuildingName())){
      ev=evaluateHexForWonder(q,r);
    }else if(getActiveBuildingName()){
      const building=BUILDING_BY_NAME.get(getActiveBuildingName());
      ev=building?evaluateHexForBuilding(q,r,building,{currentAge:age}):{dist:hexDistance(0,0,q,r),isOuter:hexDistance(0,0,q,r)>BUILD_RADIUS,valid:false,score:0,adjYield:0,reason:""};
    }else{
      ev={dist:hexDistance(0,0,q,r),isOuter:hexDistance(0,0,q,r)>BUILD_RADIUS,valid:false,score:0,adjYield:0,reason:""};
    }
    const isCenter=q===0&&r===0;
    const isOptimal=optimalSet.has(key);
    const isSelected=key===getSelectedHexKey();
    const clearTerrainBlocked=getActiveBrush()==="clear"&&!isBuildingsMode()
      &&(isCenter||tile.isWonder||tile.buildings?.length||
        (tile.type!=="wonder"&&(tile.improvement||tile.hasImprovement||tile.improvements?.length)));

    const cellClasses=["hex-cell"];
    if(ev.isOuter)cellClasses.push("is-outer-ring");
    if(clearTerrainBlocked)cellClasses.push("is-clear-blocked");
    const activeSelection=getActiveBuildingName();
    if(activeSelection && stateIsPlacementMode(activeSelection, ev)){
      cellClasses.push(ev.valid?"hex-valid-target":"hex-invalid-target");
    }

    const borderClasses=["hex-border"];
    if(isCenter)borderClasses.push("is-center");
    if(ev.isOuter)borderClasses.push("is-outer");
    if(tile.isWonder)borderClasses.push("is-wonder");
    else if(eraStatus==="obsolete")borderClasses.push("is-obsolete");
    else if(eraStatus==="ageless" && tile.placedAge && tile.placedAge!==age)borderClasses.push("is-ageless");
    if(isOptimal)borderClasses.push("is-optimal");
    if(isSelected)borderClasses.push("is-selected");

    const hasFullBleedImg=!isCenter && (tile.type==="mountain" || tile.type==="coast" || tile.type==="lake" || tile.type==="river" || tile.type==="minor_river" || tile.type==="rough" || tile.type==="vegetation");
    let terrainAsset="";
    if(tile.type==="mountain")terrainAsset="assets/terrain/mountain.webp";
    else if(tile.type==="coast")terrainAsset="assets/terrain/coastal.webp";
    else if(tile.type==="lake")terrainAsset="assets/terrain/lake.webp";
    else if(tile.type==="river")terrainAsset="assets/terrain/navigable_river.webp";
    else if(tile.type==="minor_river")terrainAsset=riverAutoTile.asset;
    else if(tile.type==="rough")terrainAsset="assets/terrain/rough.webp";
    else if(tile.type==="vegetation")terrainAsset="assets/terrain/redwood_forest.webp";

    const individualBuildings=getTileBuildings(tile);

    parts.push('<g class="'+cellClasses.join(" ")+'" data-q="'+q+'" data-r="'+r+'" transform="translate('+x.toFixed(1)+','+y.toFixed(1)+')">');
    if(tile.type==="wonder"){
      const naturalWonder=NATURAL_WONDER_BY_ID.get(tile.naturalWonderId);
      parts.push('<title>'+escapeHtml(naturalWonder?naturalWonder.name:"Generic Natural Wonder")+'</title>');
    }
    parts.push('<polygon class="hex-fill" points="'+hexPolygonPoints(0, 0, HEX_SIZE)+'" fill="'+tileFillColor(tile, isOptimal, ev.isOuter, eraStatus)+'"></polygon>');

    if(isCenter){
      const centerIcon=getIsCapital()?"assets/buildings/palace.webp":adjacencyFallbackSvg("City Hall");
      if(!individualBuildings.length){
        const imgSize=36;
        const palaceFallback=safeAttrJsString(adjacencyFallbackSvg("Palace"));
        const centerFallback=getIsCapital()?' onerror="this.onerror=null;this.setAttribute(\'href\','+palaceFallback+')"':"";
        parts.push('<image class="hex-bg-img center-icon'+(getIsCapital()?"":" is-city-hall")+'" href="'+escapeHtml(centerIcon)+'"'+centerFallback+' preserveAspectRatio="xMidYMid meet" x="'+(-imgSize/2).toFixed(1)+'" y="-18" width="'+imgSize+'" height="'+imgSize+'" clip-path="url(#hex-clip)"></image>');
      }else{
        const palaceFallback=safeAttrJsString(adjacencyFallbackSvg("Palace"));
        const palaceSize=36;
        const centerFallback=getIsCapital()?' onerror="this.onerror=null;this.setAttribute(\'href\','+palaceFallback+')"':"";
        parts.push('<image class="hex-bg-img center-icon'+(getIsCapital()?"":" is-city-hall")+'" href="'+escapeHtml(centerIcon)+'"'+centerFallback+' preserveAspectRatio="xMidYMid meet" x="-36" y="-18" width="'+palaceSize+'" height="'+palaceSize+'" clip-path="url(#hex-clip)"></image>');
        const building=individualBuildings[0];
        const record=tile.buildings.find(item=>item.name===building.name);
        const status=buildingAgeStatus(record,age);
        const fallback=safeAttrJsString(fallbackSvg(building));
        const opacity=status==="obsolete"?0.58:1;
        parts.push('<image class="hex-bg-img badge-icon" href="'+escapeHtml(iconUrl(building))+'" onerror="this.onerror=null;this.setAttribute(\'href\','+fallback+')" preserveAspectRatio="xMidYMid meet" x="0" y="-18" width="'+palaceSize+'" height="'+palaceSize+'" opacity="'+opacity+'" clip-path="url(#hex-clip)"></image>');
        if(status==="obsolete"||status==="ageless"){
          const badge=status==="obsolete"?"OBS":"AG";
          parts.push('<text class="hex-era-badge'+(status==="ageless"?" is-ageless":"")+'" x="18" y="17">'+badge+'</text>');
        }
      }
    } else {
      // Base terrain visual layer clipped to the exact hexagon
      if(hasFullBleedImg){
        const fullW=HEX_SIZE*2.06;
        const fullH=HEX_SIZE*2.06;
        const bleedClass=(individualBuildings.length || tile.type==="vegetation") ? "hex-bg-img full-bleed-dim" : "hex-bg-img full-bleed";
        const terrainFallback=tile.type==="lake"?' onerror="this.onerror=null;this.setAttribute(\'href\','+safeAttrJsString(lakeTerrainFallbackSvg())+')"':"";
        const rotation=riverAutoTile?' transform="rotate('+riverAutoTile.angle+' 0 0)"':"";
        parts.push('<image class="'+bleedClass+'" href="'+escapeHtml(terrainAsset)+'"'+terrainFallback+rotation+' preserveAspectRatio="xMidYMid slice" x="'+(-fullW/2).toFixed(1)+'" y="'+(-fullH/2).toFixed(1)+'" width="'+fullW.toFixed(1)+'" height="'+fullH.toFixed(1)+'" clip-path="url(#hex-clip)"></image>');
      }

      // Feature / Wonder / Resource / District overlay layer
      if(tile.type==="wonder"){
        const naturalWonder=NATURAL_WONDER_BY_ID.get(tile.naturalWonderId);
        const imgSize=naturalWonder?38:18;
        parts.push('<image class="hex-bg-img badge-icon natural-wonder-icon" href="'+naturalWonderAsset(tile.naturalWonderId)+'" title="'+escapeHtml(naturalWonder?naturalWonder.name:"Generic Natural Wonder")+'" preserveAspectRatio="xMidYMid meet" x="'+(-imgSize/2).toFixed(1)+'" y="'+(-imgSize/2 + 1).toFixed(1)+'" width="'+imgSize+'" height="'+imgSize+'" clip-path="url(#hex-clip)"></image>');
      } else if(tile.isWonder){
        parts.push('<g clip-path="url(#hex-clip)"><polygon points="0,-16 17,12 -17,12" fill="#c9a65b" stroke="#f5dfa0" stroke-width="1.4"/><polygon points="0,-7 8,10 -8,10" fill="#473515"/><image class="hex-bg-img badge-icon" href="'+specialWonderAsset(tile.wonderId)+'" preserveAspectRatio="xMidYMid meet" x="-19" y="-18" width="38" height="38"></image></g>');
      } else if(tile.hasResource){
        const resourceAsset=tile.resourceType==="fish"?"assets/resources/fish.webp":"assets/resources/resource.webp";
        if(hasFullBleedImg || tile.type==="minor_river" || tile.type==="rough"){
          const resSize=28;
          parts.push('<circle class="hex-res-backdrop" cx="0" cy="2" r="16"></circle>');
          parts.push('<image class="hex-bg-img badge-icon" href="'+resourceAsset+'" preserveAspectRatio="xMidYMid meet" x="'+(-resSize/2).toFixed(1)+'" y="'+(-resSize/2 + 2).toFixed(1)+'" width="'+resSize+'" height="'+resSize+'" clip-path="url(#hex-clip)"></image>');
        } else {
          const imgSize=38;
          parts.push('<image class="hex-bg-img badge-icon" href="'+resourceAsset+'" preserveAspectRatio="xMidYMid meet" x="'+(-imgSize/2).toFixed(1)+'" y="'+(-imgSize/2 + 1).toFixed(1)+'" width="'+imgSize+'" height="'+imgSize+'" clip-path="url(#hex-clip)"></image>');
        }
      } else if(individualBuildings.length){
        const imgSize=individualBuildings.length===2 ? 27 : 36;
        individualBuildings.forEach((building,index)=>{
          const record=tile.buildings.find(item=>item.name===building.name);
          const status=buildingAgeStatus(record,age);
          const cx=individualBuildings.length===2 ? (index===0?-18:18) : 0;
          const opacity=status==="obsolete" ? 0.58 : 1;
          const fallback=safeAttrJsString(fallbackSvg(building));
          parts.push('<image class="hex-bg-img badge-icon" href="'+escapeHtml(iconUrl(building))+'" onerror="this.onerror=null;this.setAttribute(\'href\','+fallback+')" preserveAspectRatio="xMidYMid meet" x="'+(cx-imgSize/2).toFixed(1)+'" y="'+(-imgSize/2+1).toFixed(1)+'" width="'+imgSize+'" height="'+imgSize+'" opacity="'+opacity+'" clip-path="url(#hex-clip)"></image>');
          if(status==="obsolete"||status==="ageless"){
            const badge=status==="obsolete"?"OBS":"AG";
            parts.push('<text class="hex-era-badge'+(status==="ageless"?" is-ageless":"")+'" x="'+(cx-14).toFixed(1)+'" y="18">'+badge+'</text>');
          }
        });
      }
    }

    if(tile.isDesert){
      parts.push('<text x="-26" y="-25" fill="#edc979" stroke="#15110a" stroke-width="2" paint-order="stroke" font-size="7" font-weight="800">DES</text>');
    }
    if(clearTerrainBlocked){
      parts.push('<text class="hex-clear-blocked-tag" x="0" y="22">CLEAR BLOCKED</text>');
    }
    if(tile.resourceType==="fish"){
      parts.push('<text x="16" y="-25" fill="#a0f0e5" stroke="#10232a" stroke-width="2" paint-order="stroke" font-size="7" font-weight="800">FISH</text>');
    }

    parts.push('<polygon class="'+borderClasses.join(" ")+'" points="'+hexPolygonPoints(0, 0, HEX_SIZE)+'"></polygon>');
    parts.push('<text class="hex-coord-text" x="0" y="-19">'+q+','+r+'</text>');

    if(tile.buildings.length){
      if(tile.isWonder){
        const wNum=wonderIndexMap.get(key) || 1;
        parts.push('<text class="hex-era-badge is-ageless" x="-22" y="-6">W'+wNum+'</text>');
      }
      if(tile.specialists>0 && !tile.isWonder && eraStatus!=="obsolete"){
        const specX=isCenter?21:23;
        const specY=isCenter?-13:-6;
        parts.push('<text class="hex-spec-badge" x="'+specX+'" y="'+specY+'">S'+tile.specialists+'</text>');
      }
    }

    if(isCenter){
      if(ev.valid){
        parts.push('<text class="hex-score-text" x="0" y="28">'+ev.score.toFixed(1)+'</text>');
        parts.push('<text class="hex-dist-text" x="0" y="38">D0</text>');
      }else if(individualBuildings.length){
        parts.push('<text class="hex-dist-text" x="0" y="38">CC</text>');
      }
    }else if(ev.valid){
      parts.push('<text class="hex-score-text" x="0" y="30">'+ev.score.toFixed(1)+'</text>');
      parts.push('<text class="hex-dist-text" x="0" y="38">D'+ev.dist+'</text>');
    } else if(ev.isOuter && tile.type==="empty" && !tile.hasResource){
      parts.push('<text class="hex-outer-tag" x="0" y="24">R4</text>');
    }
    parts.push('</g>');
  });

  svg.innerHTML=parts.join("");
  renderDistrictPicker();
}
  return {renderHexMap};
}

function stateIsPlacementMode(activeSelection, ev){
  return Boolean(activeSelection) && Number.isFinite(ev.dist);
}

export function createClusterRenderer(dependencies) {
  const {
    adjacencyIconEntries, adjacencyImgHtml, displayAdjacency, domRefs,
    districtBuilding, districtsBadgeLabel, escapeHtml, getActiveAdjacencyFilter,
    getCurrentClusters
  } = dependencies;function clusterAdjacencyEntries(cluster){
  const seen=new Map();
  cluster.buildings.forEach(building=>{
    adjacencyIconEntries(displayAdjacency(building)).forEach(({asset,label})=>{
      if(!seen.has(label))seen.set(label,asset);
    });
  });
  return [...seen.entries()].map(([label,asset])=>({label,asset}));
}

function renderClusterCard(cluster){
  const count=cluster.buildings.length;
  const singleClass=count===1?" single-building":"";
  const sharedAdj=clusterAdjacencyEntries(cluster);
  const adjStrip=sharedAdj.length
    ?'<div class="cluster-adj-strip" aria-label="GROUP ADJACENCIES">'+sharedAdj.map(({asset,label})=>adjacencyImgHtml(asset,label,"cluster-adj-mini",label)).join("")+"</div>"
    :"";
  const tagsHtml=cluster.tags.length
    ?'<div class="district-tags">'+cluster.tags.map(tag=>'<span>'+escapeHtml(tag)+"</span>").join("")+"</div>"
    :"";
  const metaHtml=(adjStrip||tagsHtml)?'<div class="cluster-head-meta">'+tagsHtml+adjStrip+"</div>":"";
  const noteHtml=cluster.note?'<p class="cluster-note">'+escapeHtml(cluster.note)+"</p>":"";
  const desktopCols=Math.min(count,5);

  return '<article class="cluster-card kind-'+cluster.kind+singleClass+'" data-cluster-id="'+escapeHtml(cluster.id)+'" data-count="'+count+'" style="--span-desktop:'+cluster.spanDesktop+';--b-cols:'+desktopCols+'">'+
    '<header class="cluster-head">'+
      '<div class="cluster-head-main">'+
        '<span class="cluster-districts-badge">'+escapeHtml(districtsBadgeLabel(cluster.minDistricts,cluster.maxDistricts))+'</span>'+
        '<div class="cluster-title-group">'+
          '<h3 class="cluster-title">'+escapeHtml(cluster.title)+'</h3>'+
          '<span class="cluster-rule">'+escapeHtml(cluster.ruleText)+'</span>'+
        '</div>'+
      '</div>'+
      metaHtml+
    '</header>'+
    noteHtml+
    '<div class="cluster-buildings">'+cluster.buildings.map(districtBuilding).join("")+'</div>'+
  '</article>';
}

function renderAdjacencySummary(clusters){
  const counts=new Map();
  const icons=new Map();

  clusters.forEach(cluster=>{
    const perLabel=new Map();
    cluster.buildings.forEach(building=>{
      const seenInBuilding=new Set();
      adjacencyIconEntries(displayAdjacency(building)).forEach(({asset,label})=>{
        icons.set(label,asset);
        if(seenInBuilding.has(label))return;
        seenInBuilding.add(label);
        perLabel.set(label,(perLabel.get(label)||0)+1);
      });
    });
    perLabel.forEach((matchingBuildings,label)=>{
      const districtsNeeded=Math.min(cluster.maxDistricts,Math.ceil(matchingBuildings/(cluster.singleSlot?1:2)));
      counts.set(label,(counts.get(label)||0)+districtsNeeded);
    });
  });

  const totalMin=clusters.reduce((sum,c)=>sum+c.minDistricts,0);
  const totalMax=clusters.reduce((sum,c)=>sum+c.maxDistricts,0);
  domRefs.get("districtTotal").textContent=totalMin===totalMax?String(totalMin):totalMin+"–"+totalMax;

  domRefs.get("adjacencySummary").innerHTML=[...counts.entries()]
    .sort(([a,countA],[b,countB])=>countB-countA||a.localeCompare(b))
    .map(([label,count])=>
      '<button type="button" class="adjacency-demand-item" data-adjacency="'+escapeHtml(label)+'" aria-pressed="false" title="FILTER GROUPS REQUIRING '+escapeHtml(label.toUpperCase())+'">'+
      '<span class="adjacency-demand-icon">'+adjacencyImgHtml(icons.get(label),label,"")+'</span>'+
      '<span class="adjacency-demand-copy"><strong>'+escapeHtml(label)+'</strong></span>'+
      '<span class="adjacency-demand-count" aria-hidden="true">'+count+"</span></button>"
    ).join("");

  applyAdjacencyFilter();
}

  function applyAdjacencyFilter(){
    const activeFilter=getActiveAdjacencyFilter();
    const listEl=domRefs.get("pairList");
    const cards=[...listEl.querySelectorAll(".cluster-card")];
    listEl.classList.toggle("is-filtered",Boolean(activeFilter));
    let visibleGroups=0;
    let matchingDistricts=0;
    cards.forEach(card=>{
      const buildingEls=[...card.querySelectorAll(".district-building")];
      if(!activeFilter){
        card.hidden=false;
        buildingEls.forEach(el=>el.classList.remove("adj-match","adj-dim"));
        return;
      }
      let matchedCount=0;
      buildingEls.forEach(el=>{
        const hit=[...el.querySelectorAll(".district-adjacency-icons .adjacency-icon")].some(icon=>icon.alt===activeFilter);
        el.classList.toggle("adj-match",hit);
        el.classList.toggle("adj-dim",!hit);
        if(hit)matchedCount++;
      });
      const matches=matchedCount>0;
      card.hidden=!matches;
      if(matches){
        visibleGroups++;
        const cluster=getCurrentClusters().find(item=>item.id===card.dataset.clusterId);
        if(cluster)matchingDistricts+=Math.min(cluster.maxDistricts,Math.ceil(matchedCount/(cluster.singleSlot?1:2)));
      }
    });
    domRefs.get("adjacencySummary").querySelectorAll(".adjacency-demand-item").forEach(button=>{
      const active=button.dataset.adjacency===activeFilter;
      button.classList.toggle("active",active);
      button.setAttribute("aria-pressed",String(active));
    });
    domRefs.get("showAllDistricts").hidden=!activeFilter;
    domRefs.get("adjacencyFilterStatus").textContent=activeFilter
      ?matchingDistricts+" "+(matchingDistricts===1?"DISTRICT":"DISTRICTS")+" ACROSS "+visibleGroups+" "+(visibleGroups===1?"GROUP":"GROUPS")+" SHOWN FOR "+activeFilter.toUpperCase()+" ADJACENCY."
      :"";
  }

  function refreshClustersOnly(){
    domRefs.get("pairList").innerHTML=getCurrentClusters().map(renderClusterCard).join("")||'<div class="pair-list-empty">NO BUILDINGS AVAILABLE FOR THIS SELECTION.</div>';
    applyAdjacencyFilter();
  }

  return { applyAdjacencyFilter, renderAdjacencySummary, refreshClustersOnly };
}