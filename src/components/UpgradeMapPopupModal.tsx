import { Compass, Hammer, MapPin, Sparkles, Star, X } from 'lucide-react';
import { HudSnapshot, VillageProjectId } from '../game/types';
import {
  MAX_PROJECT_LEVEL,
  VILLAGE_PROJECTS,
  getProjectActivityForLevel,
} from '../game/villageProjects';
import {
  PINECREST_LAKE_CENTER,
  PINECREST_LAKE_RADIUS,
  POND_CHANNEL_END,
  POND_CHANNEL_START,
  RIVER_BRIDGES,
  RIVER_SPLINE_SAMPLES,
  SUNBEAM_CREEK_END,
  SUNBEAM_CREEK_START,
  SUNBEAM_LAKE_CENTER,
  SUNBEAM_LAKE_RADIUS,
} from '../game/riverData';
import { POND_CENTER, POND_RADIUS } from '../game/worldData';

interface UpgradeMapPopupModalProps {
  hud: HudSnapshot;
  projectId: VillageProjectId;
  level: number;
  onPortalFly: (projectId: VillageProjectId) => void;
  onBackToBuilder: () => void;
  onClose: () => void;
}

export function UpgradeMapPopupModal({
  hud,
  projectId,
  level,
  onPortalFly,
  onBackToBuilder,
  onClose,
}: UpgradeMapPopupModalProps) {
  const project = VILLAGE_PROJECTS.find((p) => p.id === projectId);
  if (!project) return null;

  const tierInfo = level >= 2 ? project.levelUpgrades.find((u) => u.level === level) : null;
  const activity = getProjectActivityForLevel(project, level);
  const distMeters = Math.round(
    Math.hypot(hud.playerPos.x - project.x, hud.playerPos.z - project.z),
  );

  // SVG Atlas projection matching WorldMapModal
  const width = 420;
  const height = 420;
  const worldSpan = 490;
  const toX = (wx: number) => width / 2 + (wx / worldSpan) * width;
  const toY = (wz: number) => height / 2 + (wz / worldSpan) * height;

  const px = toX(hud.playerPos.x);
  const py = toY(hud.playerPos.z);
  const tx = toX(project.x);
  const ty = toY(project.z);

  // Curved aerial flight path arc between player & upgraded building
  const midX = (px + tx) * 0.5;
  const midY = (py + ty) * 0.5 - Math.min(48, Math.max(18, Math.hypot(tx - px, ty - py) * 0.28));
  const flightArcD = `M ${px.toFixed(1)} ${py.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;

  const riverPathD = (() => {
    const parts: string[] = [];
    for (let i = 0; i < RIVER_SPLINE_SAMPLES.length; i += 2) {
      const s = RIVER_SPLINE_SAMPLES[i];
      parts.push(`${i === 0 ? 'M' : 'L'} ${toX(s.x).toFixed(1)} ${toY(s.z).toFixed(1)}`);
    }
    return `${parts.join(' ')} Z`;
  })();

  const isBrandNew = level <= 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#142a1e]/72 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] border-[3px] border-[#f4c44e] bg-[#fffdf7] text-[#1d3526] shadow-2xl">
        {/* Celebratory Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#f2e2b5] bg-gradient-to-r from-[#fff6d6] via-[#effbf3] to-[#e9f8ff] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#eb9c19] text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-display text-lg font-extrabold text-[#1d3526]">
                  {isBrandNew ? `Built ${project.name}!` : `${project.name} Upgraded!`}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e59a13] px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-white">
                  <Star className="h-3 w-3 fill-current" />
                  Lv.{level}/{MAX_PROJECT_LEVEL}
                </span>
              </div>
              <p className="truncate text-xs font-bold text-[#4a6f59]">
                {tierInfo ? `Unlocked: ${tierInfo.title}` : project.locationName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close upgrade map"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#e3d2a4] bg-white text-[#355943] hover:bg-[#fff6dc]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body: Map + Details & Portal CTA */}
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 sm:flex-row sm:p-5">
          {/* Left: Valley Map showing upgraded building pin + portal flight arc */}
          <div className="flex flex-1 flex-col items-center justify-center">
            <div className="relative w-full max-w-[330px] sm:max-w-none">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full rounded-2xl border-2 border-[#a4dfba] bg-[#5fa859] shadow-inner"
                aria-label={`Map showing ${project.name} at ${project.locationName}`}
              >
                {/* Regions */}
                <circle cx={toX(-124)} cy={toY(-120)} r={74} fill="#4d796c" />
                <circle cx={toX(-64)} cy={toY(-64)} r={74} fill="#315c3a" />
                <circle cx={toX(86)} cy={toY(-60)} r={74} fill="#88c273" />
                <circle cx={toX(74)} cy={toY(42)} r={80} fill="#76bd55" />
                <circle cx={toX(-66)} cy={toY(80)} r={78} fill="#6c7d78" />
                <circle cx={toX(0)} cy={toY(-2)} r={42} fill="#66aa56" />

                {/* River & Lakes */}
                <path
                  d={riverPathD}
                  fill="none"
                  stroke="#39a7d4"
                  strokeWidth={12}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={riverPathD}
                  fill="none"
                  stroke="#66cef0"
                  strokeWidth={8.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line
                  x1={toX(POND_CHANNEL_START.x)}
                  y1={toY(POND_CHANNEL_START.z)}
                  x2={toX(POND_CHANNEL_END.x)}
                  y2={toY(POND_CHANNEL_END.z)}
                  stroke="#66cef0"
                  strokeWidth={7.5}
                  strokeLinecap="round"
                />
                <circle
                  cx={toX(PINECREST_LAKE_CENTER.x)}
                  cy={toY(PINECREST_LAKE_CENTER.z)}
                  r={(PINECREST_LAKE_RADIUS / worldSpan) * width}
                  fill="#4bbde6"
                />
                <line
                  x1={toX(SUNBEAM_CREEK_START.x)}
                  y1={toY(SUNBEAM_CREEK_START.z)}
                  x2={toX(SUNBEAM_CREEK_END.x)}
                  y2={toY(SUNBEAM_CREEK_END.z)}
                  stroke="#66cef0"
                  strokeWidth={7}
                  strokeLinecap="round"
                />
                <circle
                  cx={toX(SUNBEAM_LAKE_CENTER.x)}
                  cy={toY(SUNBEAM_LAKE_CENTER.z)}
                  r={(SUNBEAM_LAKE_RADIUS / worldSpan) * width}
                  fill="#54cdf2"
                />
                <circle
                  cx={toX(POND_CENTER.x)}
                  cy={toY(POND_CENTER.z)}
                  r={(POND_RADIUS / worldSpan) * width}
                  fill="#57bce0"
                />

                {RIVER_BRIDGES.map((br) => {
                  const bx = toX(br.x);
                  const by = toY(br.z);
                  const deg = (-br.yaw * 180) / Math.PI;
                  return (
                    <rect
                      key={br.id}
                      x={bx - 7}
                      y={by - 3}
                      width={14}
                      height={6}
                      rx={1.5}
                      fill={br.style === 'stone' ? '#dedad0' : '#9d6d43'}
                      transform={`rotate(${deg.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)})`}
                    />
                  );
                })}

                {/* Other Built Projects */}
                {VILLAGE_PROJECTS.map((other) => {
                  if (other.id === project.id || !hud.builtProjects.includes(other.id)) return null;
                  return (
                    <circle
                      key={other.id}
                      cx={toX(other.x)}
                      cy={toY(other.z)}
                      r={4.2}
                      fill="#2eb85c"
                      stroke="#ffffff"
                      strokeWidth={1.1}
                      opacity={0.85}
                    />
                  );
                })}

                {/* Magic Portal Flight Arc from Player -> Building */}
                <path
                  d={flightArcD}
                  fill="none"
                  stroke="#38e8ff"
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  opacity={0.42}
                />
                <path
                  d={flightArcD}
                  fill="none"
                  stroke="#fff59d"
                  strokeWidth={2.5}
                  strokeDasharray="6 5"
                  strokeLinecap="round"
                />

                {/* Player Pin */}
                <g transform={`translate(${px}, ${py})`}>
                  <circle cx={0} cy={0} r={7.5} fill="#ffffff" stroke="#1d3526" strokeWidth={2} />
                  <circle cx={0} cy={0} r={3.5} fill="#28a85a" />
                  <rect x={-16} y={9} width={32} height={13} rx={6} fill="#1d3526" opacity={0.88} />
                  <text
                    x={0}
                    y={18}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="8.5"
                    fontWeight="800"
                  >
                    You
                  </text>
                </g>

                {/* Pulsing Golden Beacon on Upgraded Building */}
                <g transform={`translate(${tx}, ${ty})`}>
                  <circle cx={0} cy={0} r={22} fill="rgba(56, 232, 255, 0.22)" stroke="#38e8ff" strokeWidth={2}>
                    <animate attributeName="r" values="14;26;14" dur="1.8s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.9;0.2;0.9" dur="1.8s" repeatCount="indefinite" />
                  </circle>
                  <circle cx={0} cy={0} r={12.5} fill="#f59e0b" stroke="#ffffff" strokeWidth={2.5} />
                  <text
                    x={0}
                    y={4}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="12"
                    fontWeight="900"
                  >
                    ★
                  </text>
                </g>

                {/* Building Label Badge */}
                {(() => {
                  const label = project.name.length > 22 ? `${project.name.slice(0, 21)}…` : project.name;
                  const lw = label.length * 6.2 + 18;
                  const clampedX = Math.max(lw / 2 + 8, Math.min(width - lw / 2 - 8, tx));
                  const labelY = ty > height - 48 ? ty - 28 : ty + 24;
                  return (
                    <g>
                      <rect
                        x={clampedX - lw / 2}
                        y={labelY - 10}
                        width={lw}
                        height={20}
                        rx={10}
                        fill="#1d3526"
                        stroke="#ffd54f"
                        strokeWidth={1.4}
                      />
                      <text
                        x={clampedX}
                        y={labelY + 3.5}
                        textAnchor="middle"
                        fill="#fff8dc"
                        fontSize="10"
                        fontWeight="800"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })()}
              </svg>
            </div>
          </div>

          {/* Right: Upgrade Showcase + Portal Fly Button */}
          <div className="flex flex-1 flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <div className="rounded-2xl border-2 border-[#f2d68a] bg-[#fffbef] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#9c6106]">
                  <MapPin className="h-3.5 w-3.5" />
                  {project.locationName} · {distMeters}m away
                </div>
                <h3 className="mt-1 font-display text-base font-extrabold text-[#1d3526]">
                  {tierInfo ? tierInfo.title : project.name}
                </h3>
                <p className="mt-1 text-xs font-semibold leading-relaxed text-[#4b6957]">
                  {tierInfo ? tierInfo.teaser : project.tagline}
                </p>
              </div>

              <div className="rounded-2xl border-2 border-[#9ce2b6] bg-[#edfff3] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#17783d]">
                  <Sparkles className="h-3.5 w-3.5" />
                  New Bunny Mini-Activity Unlocked!
                </div>
                <p className="mt-1 font-display text-sm font-extrabold text-[#154f2b]">
                  {activity.activityName}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#336647]">
                  Fly over and interact at the building to watch your bunny do this live in 3D!
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => onPortalFly(project.id)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0ea5e9] via-[#22b8cf] to-[#2eb85c] px-4 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#0b6f9c] transition hover:brightness-105 active:translate-y-0.5"
              >
                <Compass className="h-4 w-4" />
                Open Portal &amp; Fly There!
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onBackToBuilder}
                  className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#c7e6d2] bg-white px-3 py-2 text-xs font-extrabold text-[#2b573c] hover:bg-[#effaf2]"
                >
                  <Hammer className="h-3.5 w-3.5" />
                  Keep Building
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border-2 border-[#e2e8e4] bg-[#f7faf8] px-3 py-2 text-xs font-extrabold text-[#4d6958] hover:bg-[#edf3ef]"
                >
                  Stay Here
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
