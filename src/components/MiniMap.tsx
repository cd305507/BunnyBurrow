import { ChevronDown, ChevronUp, Map as MapIcon } from 'lucide-react';
import {
  PINECREST_LAKE_CENTER,
  PINECREST_LAKE_RADIUS,
  POND_CHANNEL_END,
  POND_CHANNEL_START,
  RIVER_BRIDGES,
  RIVER_DOCKS,
  RIVER_ISLAND_POS,
  RIVER_ISLAND_RADIUS,
  RIVER_SPLINE_SAMPLES,
  SUNBEAM_CREEK_END,
  SUNBEAM_CREEK_START,
  SUNBEAM_LAKE_CENTER,
  SUNBEAM_LAKE_RADIUS,
} from '../game/riverData';
import {
  HOUSE_DOORS,
  LAND_CHESTS,
  LANDMARKS,
  NORTH_BRIDGE_X,
  NORTH_BRIDGE_Z,
  POND_CENTER,
  POND_ISLAND_RADIUS,
  POND_RADIUS,
  TRIAL_COURSES,
  WORLD_LAYOUT,
} from '../game/worldData';
import { FUR_PALETTES, HudSnapshot } from '../game/types';

interface MiniMapProps {
  hud: HudSnapshot;
  minimized: boolean;
  onToggleMinimize: () => void;
  onOpenFullMap: () => void;
}

export function MiniMap({
  hud,
  minimized,
  onToggleMinimize,
  onOpenFullMap,
}: MiniMapProps) {
  const size = 148;
  const half = size / 2;
  const worldSpan = 440;

  if (minimized) {
    return (
      <div className="pointer-events-auto fixed bottom-4 left-4 z-20 flex items-center gap-1 rounded-full border-2 border-[#8cd4a1] bg-white/95 p-1 shadow-lg">
        <button
          type="button"
          onClick={onOpenFullMap}
          title="Open Countryside Map (M)"
          className="flex items-center gap-1.5 rounded-full bg-[#edfaf1] px-3 py-1.5 text-xs font-extrabold text-[#1d3526] transition-colors hover:bg-[#dbf5e4]"
        >
          <MapIcon className="h-3.5 w-3.5 text-[#22a055]" />
          <span>Map</span>
          <span className="font-mono text-[10px] text-[#28a85a]">M</span>
        </button>
        <button
          type="button"
          onClick={onToggleMinimize}
          title="Expand Mini-Map"
          aria-label="Expand Mini-Map"
          className="flex h-7 w-7 items-center justify-center rounded-full text-[#28a85a] transition-colors hover:bg-[#e7f8ed]"
        >
          <ChevronUp className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const toMapX = (wx: number) => half + (wx / worldSpan) * size;
  const toMapY = (wz: number) => half + (wz / worldSpan) * size;

  const riverPathD = (() => {
    const parts: string[] = [];
    for (let i = 0; i < RIVER_SPLINE_SAMPLES.length; i += 3) {
      const s = RIVER_SPLINE_SAMPLES[i];
      parts.push(
        `${i === 0 ? 'M' : 'L'} ${toMapX(s.x).toFixed(1)} ${toMapY(s.z).toFixed(1)}`,
      );
    }
    return `${parts.join(' ')} Z`;
  })();

  const trailStr = hud.trailPoints
    .map((p) => `${toMapX(p.x).toFixed(1)},${toMapY(p.z).toFixed(1)}`)
    .join(' ');

  const exploredSet = new Set(hud.exploredCells);
  const collectedSet = new Set(hud.collectedIds);
  const openedChestSet = new Set(hud.openedLandChests);

  const px = toMapX(hud.playerPos.x);
  const py = toMapY(hud.playerPos.z);
  const deg = (hud.playerYaw * 180) / Math.PI;

  return (
    <div className="pointer-events-auto fixed bottom-4 left-4 z-20 flex flex-col items-center gap-1 rounded-2xl border-2 border-[#8cd4a1] bg-white/95 p-2 shadow-xl">
      <div className="relative">
        <button
          type="button"
          onClick={onOpenFullMap}
          title="Open Countryside Map & Goals (M)"
          className="block overflow-hidden rounded-full border-2 border-[#a4dfba] shadow-inner transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-[#2fb85d]"
        >
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="block bg-[#68a85a]"
          >
            <defs>
              <mask id="minimap-explored-mask">
                <rect width={size} height={size} fill="white" fillOpacity={0.38} />
                {hud.exploredCells.map((key) => {
                  const [gx, gz] = key.split(',').map(Number);
                  return (
                    <circle
                      key={key}
                      cx={toMapX(gx * 10)}
                      cy={toMapY(gz * 10)}
                      r={7.5}
                      fill="white"
                    />
                  );
                })}
              </mask>
            </defs>

            <g mask="url(#minimap-explored-mask)">
              {/* Pinecrest Alpine Zone */}
              <circle cx={toMapX(-124)} cy={toMapY(-120)} r={24} fill="#507b6e" />
              {/* Whispering Woods zone */}
              <circle cx={toMapX(-64)} cy={toMapY(-64)} r={24} fill="#3c6d45" />
              {/* Blossom Orchard zone */}
              <circle cx={toMapX(86)} cy={toMapY(-60)} r={25} fill="#88c273" />
              {/* Buttercup Meadows zone */}
              <circle cx={toMapX(74)} cy={toMapY(42)} r={27} fill="#82c45e" />
              {/* Starlight Ridge zone */}
              <circle cx={toMapX(-66)} cy={toMapY(80)} r={26} fill="#6c7d78" />

              {/* Dirt paths */}
              <line x1={toMapX(0)} y1={toMapY(12)} x2={toMapX(0)} y2={toMapY(-8)} stroke="#dfc08b" strokeWidth={2} strokeLinecap="round" />
              <line x1={toMapX(-8)} y1={toMapY(-6)} x2={toMapX(86)} y2={toMapY(18)} stroke="#dfc08b" strokeWidth={2} strokeLinecap="round" />
              <line x1={toMapX(-2)} y1={toMapY(-8)} x2={toMapX(-52)} y2={toMapY(-58)} stroke="#dfc08b" strokeWidth={1.8} strokeLinecap="round" />
              <line x1={toMapX(10)} y1={toMapY(-10)} x2={toMapX(NORTH_BRIDGE_X)} y2={toMapY(NORTH_BRIDGE_Z)} stroke="#dfc08b" strokeWidth={1.8} strokeLinecap="round" />
              <line x1={toMapX(NORTH_BRIDGE_X)} y1={toMapY(NORTH_BRIDGE_Z)} x2={toMapX(94)} y2={toMapY(-54)} stroke="#dfc08b" strokeWidth={1.8} strokeLinecap="round" />
              <line x1={toMapX(-8)} y1={toMapY(6)} x2={toMapX(-68)} y2={toMapY(78)} stroke="#dfc08b" strokeWidth={1.8} strokeLinecap="round" />

              {/* Shared Bramble River Closed Loop */}
              <path
                d={riverPathD}
                fill="none"
                stroke="#46bce6"
                strokeWidth={3.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Pond Side Channel */}
              <line
                x1={toMapX(POND_CHANNEL_START.x)}
                y1={toMapY(POND_CHANNEL_START.z)}
                x2={toMapX(POND_CHANNEL_END.x)}
                y2={toMapY(POND_CHANNEL_END.z)}
                stroke="#46bce6"
                strokeWidth={3.1}
                strokeLinecap="round"
              />

              {/* Pinecrest Lake */}
              <circle
                cx={toMapX(PINECREST_LAKE_CENTER.x)}
                cy={toMapY(PINECREST_LAKE_CENTER.z)}
                r={(PINECREST_LAKE_RADIUS / worldSpan) * size}
                fill="#3db4e3"
              />

              {/* Sunbeam Creek & Sunbeam Mirror Lake */}
              <line
                x1={toMapX(SUNBEAM_CREEK_START.x)}
                y1={toMapY(SUNBEAM_CREEK_START.z)}
                x2={toMapX(SUNBEAM_CREEK_END.x)}
                y2={toMapY(SUNBEAM_CREEK_END.z)}
                stroke="#46bce6"
                strokeWidth={2.9}
                strokeLinecap="round"
              />
              <circle
                cx={toMapX(SUNBEAM_LAKE_CENTER.x)}
                cy={toMapY(SUNBEAM_LAKE_CENTER.z)}
                r={(SUNBEAM_LAKE_RADIUS / worldSpan) * size}
                fill="#44c3eb"
              />

              {/* Sparkling Pond & Island */}
              <circle
                cx={toMapX(POND_CENTER.x)}
                cy={toMapY(POND_CENTER.z)}
                r={(POND_RADIUS / worldSpan) * size}
                fill="#46bce6"
              />
              <circle
                cx={toMapX(POND_CENTER.x)}
                cy={toMapY(POND_CENTER.z)}
                r={(POND_ISLAND_RADIUS / worldSpan) * size}
                fill="#7ac766"
              />

              {/* River Island */}
              <circle
                cx={toMapX(RIVER_ISLAND_POS.x)}
                cy={toMapY(RIVER_ISLAND_POS.z)}
                r={Math.max(2, (RIVER_ISLAND_RADIUS / worldSpan) * size)}
                fill="#7ac766"
              />

              {/* All 6 River Bridges */}
              {RIVER_BRIDGES.map((br) => (
                <rect
                  key={br.id}
                  x={toMapX(br.x) - 2.6}
                  y={toMapY(br.z) - 1.4}
                  width={5.2}
                  height={2.8}
                  rx={0.7}
                  fill={br.style === 'stone' ? '#d4d0c5' : '#9d6d43'}
                  transform={`rotate(${((-br.yaw * 180) / Math.PI).toFixed(0)} ${toMapX(br.x).toFixed(1)} ${toMapY(br.z).toFixed(1)})`}
                />
              ))}

              {/* Boat Docks */}
              {RIVER_DOCKS.map((d) => (
                <circle
                  key={d.id}
                  cx={toMapX(d.x)}
                  cy={toMapY(d.z)}
                  r={1.5}
                  fill="#ffffff"
                  stroke="#0284c7"
                  strokeWidth={0.75}
                />
              ))}

              {/* Active Rippling Fishing Hotspots */}
              {hud.fishingHotspots.map((hs) => (
                <circle
                  key={hs.id}
                  cx={toMapX(hs.x)}
                  cy={toMapY(hs.z)}
                  r={2.1}
                  fill="none"
                  stroke="#ffe266"
                  strokeWidth={0.9}
                />
              ))}
            </g>

            {/* Visited Breadcrumb Trail */}
            {hud.trailPoints.length > 1 && (
              <polyline
                points={trailStr}
                fill="none"
                stroke="#fff4ba"
                strokeWidth={1.25}
                strokeDasharray="2 2"
                strokeLinecap="round"
                opacity={0.85}
              />
            )}

            {/* Uncollected Items in Explored Zones */}
            {WORLD_LAYOUT.collectibles.map((c) => {
              if (c.interiorId || collectedSet.has(c.id)) return null;
              const cellKey = `${Math.round(c.x / 10)},${Math.round(c.z / 10)}`;
              if (!exploredSet.has(cellKey)) return null;
              const fill =
                c.type === 'golden_carrot'
                  ? '#ffe154'
                  : c.type === 'berry'
                    ? '#ff6b9e'
                    : c.type === 'mushroom'
                      ? '#ffc15e'
                      : c.type === 'clover'
                        ? '#46ff87'
                        : c.type === 'apple'
                          ? '#ef4444'
                          : '#ff8a2b';
              return (
                <circle
                  key={c.id}
                  cx={toMapX(c.x)}
                  cy={toMapY(c.z)}
                  r={c.type === 'golden_carrot' ? 1.7 : 1}
                  fill={fill}
                />
              );
            })}

            {/* Unopened Treasure Chests in Explored Zones */}
            {LAND_CHESTS.map((ch) => {
              if (openedChestSet.has(ch.id)) return null;
              const cellKey = `${Math.round(ch.x / 10)},${Math.round(ch.z / 10)}`;
              if (!exploredSet.has(cellKey)) return null;
              return (
                <rect
                  key={ch.id}
                  x={toMapX(ch.x) - 1.8}
                  y={toMapY(ch.z) - 1.5}
                  width={3.6}
                  height={3}
                  rx={0.6}
                  fill="#fbbf24"
                  stroke="#78350f"
                  strokeWidth={0.7}
                />
              );
            })}

            {/* Enterable Houses */}
            {HOUSE_DOORS.map((d) => (
              <rect
                key={d.id}
                x={toMapX(d.outsideX) - 1.9}
                y={toMapY(d.outsideZ) - 1.9}
                width={3.8}
                height={3.8}
                rx={0.7}
                fill="#f7c96d"
                stroke="#3b2514"
                strokeWidth={0.65}
              />
            ))}

            {/* Hop Dash Trial Markers */}
            {TRIAL_COURSES.map((tr) => (
              <circle
                key={tr.id}
                cx={toMapX(tr.startX)}
                cy={toMapY(tr.startZ)}
                r={1.9}
                fill="#ff8c24"
                stroke="#3b2514"
                strokeWidth={0.65}
              />
            ))}

            {/* Landmarks */}
            {LANDMARKS.map((lm) => {
              const discovered = hud.discoveredLandmarks.includes(lm.id);
              return (
                <circle
                  key={lm.id}
                  cx={toMapX(lm.x)}
                  cy={toMapY(lm.z)}
                  r={discovered ? 2.4 : 1.7}
                  fill={discovered ? '#ffd23f' : 'rgba(255,255,255,0.5)'}
                  stroke="#3b2514"
                  strokeWidth={0.85}
                />
              );
            })}

            {/* Live NPC Villagers */}
            {hud.npcPositions.map((npc) => (
              <circle
                key={`mini_npc_${npc.id}`}
                cx={toMapX(npc.x)}
                cy={toMapY(npc.z)}
                r={2.3}
                fill={FUR_PALETTES[npc.furColor].swatch}
                stroke="#ec4899"
                strokeWidth={1}
              />
            ))}

            {/* Baby Bunnies: Filled Hearts when Rescued, Faint ? Near Discovered Spots */}
            {hud.babyMapStates.map((b) => {
              if (!b.rescued && !b.discoveredNear) return null;
              const bx = toMapX(b.x);
              const by = toMapY(b.z);
              if (b.rescued) {
                return (
                  <g key={`mini_baby_${b.id}`} transform={`translate(${bx}, ${by})`}>
                    <path
                      d="M0 2.1 C-2 0.2 -2.9 -1.5 -1.4 -2.3 C-0.5 -2.8 0 -1.9 0 -1.5 C0 -1.9 0.5 -2.8 1.4 -2.3 C2.9 -1.5 2 0.2 0 2.1 Z"
                      fill="#ec4880"
                      stroke="#ffffff"
                      strokeWidth={0.5}
                    />
                  </g>
                );
              }
              return (
                <g key={`mini_baby_${b.id}`} transform={`translate(${bx}, ${by})`} opacity={0.8}>
                  <circle cx={0} cy={0} r={2.5} fill="#fff4f8" stroke="#d95384" strokeWidth={0.7} />
                  <text x={0} y={1.4} textAnchor="middle" fill="#c72c61" fontSize="4.4" fontWeight="900">
                    ?
                  </text>
                </g>
              );
            })}

            {/* Active Hide & Seek / Valley Event Pulse */}
            {hud.activeHideAndSeek && (
              <circle
                cx={toMapX(hud.activeHideAndSeek.centerX)}
                cy={toMapY(hud.activeHideAndSeek.centerZ)}
                r={8}
                fill="rgba(236, 72, 153, 0.22)"
                stroke="#ff4785"
                strokeWidth={1.4}
                strokeDasharray="2.5 2"
              />
            )}
            {hud.activeWorldEvent && (
              <circle
                cx={toMapX(hud.activeWorldEvent.x)}
                cy={toMapY(hud.activeWorldEvent.z)}
                r={7}
                fill="rgba(245, 158, 11, 0.22)"
                stroke="#ffb72b"
                strokeWidth={1.5}
              />
            )}

            {/* Active Waypoint Target Ring */}
            {hud.trackedGoal && (
              <circle
                cx={toMapX(hud.trackedGoal.x)}
                cy={toMapY(hud.trackedGoal.z)}
                r={5}
                fill="none"
                stroke={hud.trackedGoal.readyToComplete ? '#6be088' : '#ffe175'}
                strokeWidth={1.6}
              />
            )}

            {/* High-Contrast Player Directional Arrow */}
            <g transform={`translate(${px}, ${py})`}>
              <circle cx={0} cy={0} r={8.5} fill="rgba(255, 31, 90, 0.28)" stroke="#ffffff" strokeWidth={1.1} />
              <g transform={`rotate(${180 - deg})`}>
                <polygon
                  points="0,-7.2 5.2,5.6 0,2.5 -5.2,5.6"
                  fill="#ff1f5a"
                  stroke="#ffffff"
                  strokeWidth={1.8}
                  strokeLinejoin="round"
                />
                <polygon
                  points="0,-7.2 5.2,5.6 0,2.5 -5.2,5.6"
                  fill="#ff1f5a"
                  stroke="#18251c"
                  strokeWidth={0.8}
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </svg>
        </button>

        <button
          type="button"
          onClick={onToggleMinimize}
          title="Minimize Mini-Map"
          aria-label="Minimize Mini-Map"
          className="absolute right-0 top-0 flex h-6 w-6 items-center justify-center rounded-full border border-[#8cd4a1] bg-white/95 text-[#229950] shadow-sm transition-colors hover:bg-[#e5f8ec]"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenFullMap}
        className="flex w-full items-center justify-between px-1 text-[11px] font-extrabold text-[#1d3526] hover:text-[#1b8546]"
      >
        <span>Map · Trail</span>
        <span className="font-mono text-[10px] text-[#28a85a]">M</span>
      </button>
    </div>
  );
}
