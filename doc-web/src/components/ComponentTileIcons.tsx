import React, { type ReactNode } from 'react';
void React;

export interface ComponentTileSpec {
  id: string;
  /** Short uppercase HUD label (matching ArtCraft's monospace tile badge) */
  badge: string;
  /** Chinese subtitle shown beside the badge on hover */
  titleZh: string;
  /** Internal SPA documentation route */
  route: string;
  /** Vibrant RGB triple powering the blurred background glow halo */
  glowRgb: readonly [number, number, number];
  /** Top gradient color of the squircle tile */
  topColor: string;
  /** Bottom gradient color of the squircle tile */
  bottomColor: string;
  /** Crisp ink-and-paper SVG glyph inside a 128×128 viewBox */
  glyph: ReactNode;
}

const INK = '#0E1118';
const PAPER = '#FFFFFF';
const PAPER_SOFT = '#E9EEF7';

/**
 * 20 bespoke ArtCraft-inspired squircle component tiles, one for every
 * `unmbt/clack` component in `docs/components/`.
 */
export const COMPONENT_TILES: ComponentTileSpec[] = [
  {
    id: 'text',
    badge: 'TEXT',
    titleZh: '单行文本',
    route: '/docs/components/text',
    glowRgb: [59, 108, 255],
    topColor: '#5685FF',
    bottomColor: '#2B57E8',
    glyph: (
      <g>
        <rect x="20" y="42" width="88" height="44" rx="11" fill={PAPER} stroke={INK} strokeWidth="5" />
        <text
          x="33"
          y="73"
          fill={INK}
          fontSize="26"
          fontWeight="800"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          Aa
        </text>
        <line x1="78" y1="51" x2="78" y2="77" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <line x1="72" y1="51" x2="84" y2="51" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <line x1="72" y1="77" x2="84" y2="77" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'password',
    badge: 'PASSWORD',
    titleZh: '密码输入',
    route: '/docs/components/password',
    glowRgb: [240, 78, 55],
    topColor: '#FF6B52',
    bottomColor: '#DC3B24',
    glyph: (
      <g>
        <path
          d="M44 54V42a20 20 0 0 1 40 0v12"
          fill="none"
          stroke={PAPER}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M44 54V42a20 20 0 0 1 40 0v12"
          fill="none"
          stroke={INK}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <rect x="28" y="54" width="72" height="50" rx="12" fill={PAPER} stroke={INK} strokeWidth="5" />
        <circle cx="46" cy="79" r="5" fill={INK} />
        <circle cx="64" cy="79" r="5" fill={INK} />
        <circle cx="82" cy="79" r="5" fill={INK} />
      </g>
    ),
  },
  {
    id: 'multiline',
    badge: 'MULTILINE',
    titleZh: '多行编辑',
    route: '/docs/components/multiline',
    glowRgb: [99, 91, 255],
    topColor: '#7A73FF',
    bottomColor: '#4D44E5',
    glyph: (
      <g>
        <path
          d="M32 24h44l20 20v60H32z"
          fill={PAPER}
          stroke={INK}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d="M76 24v20h20" fill={PAPER_SOFT} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <line x1="44" y1="54" x2="78" y2="54" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        <line x1="44" y1="68" x2="82" y2="68" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        <line x1="44" y1="82" x2="66" y2="82" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        <path
          d="M78 88l22-22 9 9-22 22-12 3z"
          fill={PAPER}
          stroke={INK}
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      </g>
    ),
  },
  {
    id: 'date',
    badge: 'DATE',
    titleZh: '日期选择',
    route: '/docs/components/date',
    glowRgb: [255, 122, 26],
    topColor: '#FF9238',
    bottomColor: '#EA6309',
    glyph: (
      <g>
        <rect x="24" y="30" width="80" height="74" rx="12" fill={PAPER} stroke={INK} strokeWidth="5" />
        <path d="M24 50h80" stroke={INK} strokeWidth="5" />
        <line x1="44" y1="22" x2="44" y2="38" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        <line x1="84" y1="22" x2="84" y2="38" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        <rect x="36" y="60" width="12" height="12" rx="2.5" fill={PAPER_SOFT} stroke={INK} strokeWidth="3.5" />
        <rect x="58" y="60" width="12" height="12" rx="2.5" fill={INK} stroke={INK} strokeWidth="3.5" />
        <rect x="80" y="60" width="12" height="12" rx="2.5" fill={PAPER_SOFT} stroke={INK} strokeWidth="3.5" />
        <rect x="36" y="80" width="12" height="12" rx="2.5" fill={PAPER_SOFT} stroke={INK} strokeWidth="3.5" />
        <rect x="58" y="80" width="12" height="12" rx="2.5" fill={PAPER_SOFT} stroke={INK} strokeWidth="3.5" />
      </g>
    ),
  },
  {
    id: 'path',
    badge: 'PATH',
    titleZh: '路径补全',
    route: '/docs/components/path',
    glowRgb: [16, 185, 129],
    topColor: '#2ED49B',
    bottomColor: '#059669',
    glyph: (
      <g>
        <path
          d="M22 36a8 8 0 0 1 8-8h24l10 10h34a8 8 0 0 1 8 8v46a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8z"
          fill={PAPER}
          stroke={INK}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <line x1="47" y1="84" x2="59" y2="54" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
        <polyline
          points="70 60 84 70 70 80"
          fill="none"
          stroke={INK}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    ),
  },
  {
    id: 'confirm',
    badge: 'CONFIRM',
    titleZh: '二元确认',
    route: '/docs/components/confirm',
    glowRgb: [132, 204, 22],
    topColor: '#A3E635',
    bottomColor: '#65A30D',
    glyph: (
      <g>
        <rect x="20" y="40" width="88" height="48" rx="24" fill={PAPER} stroke={INK} strokeWidth="5" />
        <circle cx="84" cy="64" r="16" fill={INK} />
        <polyline
          points="76 64 82 70 93 58"
          fill="none"
          stroke={PAPER}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="36" y1="58" x2="48" y2="70" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
        <line x1="48" y1="58" x2="36" y2="70" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'select',
    badge: 'SELECT',
    titleZh: '单选列表',
    route: '/docs/components/select',
    glowRgb: [14, 165, 233],
    topColor: '#38BDF8',
    bottomColor: '#0284C7',
    glyph: (
      <g>
        <rect x="24" y="24" width="80" height="80" rx="14" fill={PAPER} stroke={INK} strokeWidth="5" />
        <circle cx="44" cy="46" r="7.5" fill={INK} />
        <line x1="60" y1="46" x2="88" y2="46" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
        <circle cx="44" cy="66" r="7.5" fill={PAPER} stroke={INK} strokeWidth="4.5" />
        <line x1="60" y1="66" x2="84" y2="66" stroke={INK} strokeWidth="4.5" strokeLinecap="round" opacity="0.55" />
        <circle cx="44" cy="86" r="7.5" fill={PAPER} stroke={INK} strokeWidth="4.5" />
        <line x1="60" y1="86" x2="78" y2="86" stroke={INK} strokeWidth="4.5" strokeLinecap="round" opacity="0.55" />
      </g>
    ),
  },
  {
    id: 'select-key',
    badge: 'SELECT_KEY',
    titleZh: '单键快选',
    route: '/docs/components/select-key',
    glowRgb: [245, 158, 11],
    topColor: '#FBBF24',
    bottomColor: '#D97706',
    glyph: (
      <g>
        <rect x="26" y="30" width="76" height="72" rx="14" fill={PAPER_SOFT} stroke={INK} strokeWidth="5" />
        <rect x="32" y="24" width="64" height="62" rx="11" fill={PAPER} stroke={INK} strokeWidth="5" />
        <text
          x="64"
          y="67"
          textAnchor="middle"
          fill={INK}
          fontSize="36"
          fontWeight="800"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          K
        </text>
      </g>
    ),
  },
  {
    id: 'multiselect',
    badge: 'MULTISELECT',
    titleZh: '多选列表',
    route: '/docs/components/multiselect',
    glowRgb: [34, 197, 94],
    topColor: '#4ADE80',
    bottomColor: '#16A34A',
    glyph: (
      <g>
        <rect x="24" y="24" width="80" height="80" rx="14" fill={PAPER} stroke={INK} strokeWidth="5" />
        <rect x="36" y="37" width="16" height="16" rx="4" fill={INK} />
        <polyline points="40 45 43 49 49 41" fill="none" stroke={PAPER} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="60" y1="45" x2="88" y2="45" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <rect x="36" y="59" width="16" height="16" rx="4" fill={INK} />
        <polyline points="40 67 43 71 49 63" fill="none" stroke={PAPER} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="60" y1="67" x2="84" y2="67" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <rect x="36" y="81" width="16" height="16" rx="4" fill={PAPER} stroke={INK} strokeWidth="4" />
        <line x1="60" y1="89" x2="78" y2="89" stroke={INK} strokeWidth="4.5" strokeLinecap="round" opacity="0.5" />
      </g>
    ),
  },
  {
    id: 'group-multiselect',
    badge: 'GROUP_MULTI',
    titleZh: '分组多选',
    route: '/docs/components/group-multiselect',
    glowRgb: [139, 92, 246],
    topColor: '#A78BFA',
    bottomColor: '#7C3AED',
    glyph: (
      <g>
        <rect x="26" y="26" width="76" height="20" rx="6" fill={PAPER} stroke={INK} strokeWidth="4.5" />
        <circle cx="38" cy="36" r="4.5" fill={INK} />
        <line x1="48" y1="36" x2="86" y2="36" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M38 46v44h12M38 68h12" fill="none" stroke={PAPER} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M38 46v44h12M38 68h12" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="50" y="58" width="50" height="20" rx="6" fill={PAPER} stroke={INK} strokeWidth="4.5" />
        <rect x="50" y="82" width="50" height="20" rx="6" fill={PAPER} stroke={INK} strokeWidth="4.5" />
        <rect x="58" y="64" width="8" height="8" rx="2" fill={INK} />
        <line x1="72" y1="68" x2="90" y2="68" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <rect x="58" y="88" width="8" height="8" rx="2" fill={INK} />
        <line x1="72" y1="92" x2="86" y2="92" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'autocomplete',
    badge: 'AUTOCOMPLETE',
    titleZh: '模糊单选',
    route: '/docs/components/autocomplete',
    glowRgb: [37, 99, 235],
    topColor: '#60A5FA',
    bottomColor: '#1D4ED8',
    glyph: (
      <g>
        <circle cx="56" cy="56" r="28" fill={PAPER} stroke={INK} strokeWidth="5.5" />
        <line x1="77" y1="77" x2="100" y2="100" stroke={PAPER} strokeWidth="14" strokeLinecap="round" />
        <line x1="77" y1="77" x2="100" y2="100" stroke={INK} strokeWidth="6.5" strokeLinecap="round" />
        <polyline
          points="44 56 52 64 69 47"
          fill="none"
          stroke={INK}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    ),
  },
  {
    id: 'autocomplete-multiselect',
    badge: 'AUTO_MULTI',
    titleZh: '模糊多选',
    route: '/docs/components/autocomplete-multiselect',
    glowRgb: [236, 72, 153],
    topColor: '#F472B6',
    bottomColor: '#DB2777',
    glyph: (
      <g>
        <rect x="20" y="26" width="88" height="28" rx="14" fill={PAPER} stroke={INK} strokeWidth="5" />
        <circle cx="38" cy="40" r="6.5" fill="none" stroke={INK} strokeWidth="4" />
        <line x1="43" y1="45" x2="48" y2="50" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <line x1="56" y1="40" x2="90" y2="40" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        <rect x="20" y="66" width="40" height="28" rx="9" fill={PAPER} stroke={INK} strokeWidth="4.5" />
        <circle cx="32" cy="80" r="4.5" fill={INK} />
        <line x1="41" y1="80" x2="52" y2="80" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <rect x="68" y="66" width="40" height="28" rx="9" fill={PAPER} stroke={INK} strokeWidth="4.5" />
        <circle cx="80" cy="80" r="4.5" fill={INK} />
        <line x1="89" y1="80" x2="100" y2="80" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'spinner',
    badge: 'SPINNER',
    titleZh: '加载动画',
    route: '/docs/components/spinner',
    glowRgb: [168, 85, 247],
    topColor: '#C084FC',
    bottomColor: '#9333EA',
    glyph: (
      <g>
        <circle cx="64" cy="64" r="34" fill={PAPER} stroke={INK} strokeWidth="5" />
        <circle cx="64" cy="39" r="5.5" fill={INK} />
        <circle cx="82" cy="46" r="5" fill={INK} opacity="0.88" />
        <circle cx="89" cy="64" r="4.5" fill={INK} opacity="0.72" />
        <circle cx="82" cy="82" r="4.2" fill={INK} opacity="0.55" />
        <circle cx="64" cy="89" r="3.8" fill={INK} opacity="0.4" />
        <circle cx="46" cy="82" r="3.5" fill={INK} opacity="0.28" />
        <circle cx="39" cy="64" r="3.2" fill={INK} opacity="0.18" />
        <circle cx="46" cy="46" r="4.8" fill={INK} opacity="0.94" />
        <circle cx="64" cy="64" r="8" fill={INK} />
      </g>
    ),
  },
  {
    id: 'progress',
    badge: 'PROGRESS',
    titleZh: '进度条',
    route: '/docs/components/progress',
    glowRgb: [6, 182, 212],
    topColor: '#22D3EE',
    bottomColor: '#0891B2',
    glyph: (
      <g>
        <rect x="18" y="48" width="92" height="32" rx="10" fill={PAPER} stroke={INK} strokeWidth="5" />
        <rect x="25" y="55" width="16" height="18" rx="4" fill={INK} />
        <rect x="45" y="55" width="16" height="18" rx="4" fill={INK} />
        <rect x="65" y="55" width="16" height="18" rx="4" fill={INK} />
        <rect x="85" y="55" width="18" height="18" rx="4" fill={PAPER_SOFT} stroke={INK} strokeWidth="3" strokeDasharray="3 3" />
      </g>
    ),
  },
  {
    id: 'tasks',
    badge: 'TASKS',
    titleZh: '串行任务清单',
    route: '/docs/components/tasks',
    glowRgb: [20, 184, 166],
    topColor: '#2DD4BF',
    bottomColor: '#0F766E',
    glyph: (
      <g>
        <rect x="24" y="22" width="80" height="84" rx="14" fill={PAPER} stroke={INK} strokeWidth="5" />
        <line x1="43" y1="44" x2="43" y2="86" stroke={INK} strokeWidth="3.5" strokeDasharray="4 4" />
        <circle cx="43" cy="42" r="8" fill={INK} />
        <polyline points="39 42 42 45 47 39" fill="none" stroke={PAPER} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="58" y1="42" x2="88" y2="42" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <polygon points="43 56 51 64 43 72 35 64" fill={INK} />
        <line x1="58" y1="64" x2="86" y2="64" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <circle cx="43" cy="86" r="7" fill={PAPER} stroke={INK} strokeWidth="4" />
        <line x1="58" y1="86" x2="78" y2="86" stroke={INK} strokeWidth="4.5" strokeLinecap="round" opacity="0.5" />
      </g>
    ),
  },
  {
    id: 'task-log',
    badge: 'TASK_LOG',
    titleZh: '滚动任务日志',
    route: '/docs/components/task-log',
    glowRgb: [79, 70, 229],
    topColor: '#818CF8',
    bottomColor: '#4338CA',
    glyph: (
      <g>
        <rect x="20" y="26" width="88" height="76" rx="12" fill={PAPER} stroke={INK} strokeWidth="5" />
        <line x1="20" y1="46" x2="108" y2="46" stroke={INK} strokeWidth="4.5" />
        <circle cx="33" cy="36" r="3.5" fill={INK} />
        <circle cx="45" cy="36" r="3.5" fill={INK} />
        <circle cx="57" cy="36" r="3.5" fill={INK} />
        <polyline points="32 58 40 64 32 70" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="48" y1="64" x2="90" y2="64" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        <line x1="34" y1="78" x2="80" y2="78" stroke={INK} strokeWidth="4" strokeLinecap="round" opacity="0.55" />
        <line x1="34" y1="89" x2="68" y2="89" stroke={INK} strokeWidth="4" strokeLinecap="round" opacity="0.35" />
      </g>
    ),
  },
  {
    id: 'stream-log',
    badge: 'STREAM_LOG',
    titleZh: '流式分块日志',
    route: '/docs/components/stream-log',
    glowRgb: [244, 63, 94],
    topColor: '#FB7185',
    bottomColor: '#E11D48',
    glyph: (
      <g>
        <rect x="22" y="28" width="84" height="72" rx="14" fill={PAPER} stroke={INK} strokeWidth="5" />
        <path
          d="M34 64c6-16 12-16 18 0s12 16 18 0 12-16 18 0"
          fill="none"
          stroke={INK}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="94" cy="64" r="5" fill={INK} />
      </g>
    ),
  },
  {
    id: 'intro-outro-cancel',
    badge: 'INTRO / OUTRO',
    titleZh: '导轨首尾收口',
    route: '/docs/components/intro-outro-cancel',
    glowRgb: [239, 68, 68],
    topColor: '#F87171',
    bottomColor: '#DC2626',
    glyph: (
      <g>
        <rect x="26" y="22" width="76" height="84" rx="14" fill={PAPER} stroke={INK} strokeWidth="5" />
        <path d="M56 36H44v56h12" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        <polygon points="44 54 52 64 44 74 36 64" fill={INK} />
        <line x1="62" y1="36" x2="88" y2="36" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <line x1="62" y1="64" x2="84" y2="64" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <line x1="62" y1="92" x2="80" y2="92" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'log',
    badge: 'LOG_*',
    titleZh: '导轨结构日志',
    route: '/docs/components/log',
    glowRgb: [52, 211, 153],
    topColor: '#6EE7B7',
    bottomColor: '#10B981',
    glyph: (
      <g>
        <circle cx="64" cy="64" r="36" fill={PAPER} stroke={INK} strokeWidth="5.5" />
        <circle cx="64" cy="47" r="5.5" fill={INK} />
        <line x1="64" y1="60" x2="64" y2="84" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'note-and-box',
    badge: 'NOTE & BOX',
    titleZh: '提示卡片与盒子',
    route: '/docs/components/note-and-box',
    glowRgb: [251, 146, 60],
    topColor: '#FDBA74',
    bottomColor: '#EA580C',
    glyph: (
      <g>
        <rect x="22" y="30" width="84" height="68" rx="14" fill={PAPER} stroke={INK} strokeWidth="5" />
        <rect x="34" y="22" width="38" height="16" rx="6" fill={INK} />
        <line x1="36" y1="54" x2="90" y2="54" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <line x1="36" y1="68" x2="84" y2="68" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        <line x1="36" y1="82" x2="66" y2="82" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      </g>
    ),
  },
];

export function ComponentTileArtwork({ spec }: { spec: ComponentTileSpec }) {
  const gradId = `clack-tile-grad-${spec.id}`;
  return (
    <svg
      viewBox="0 0 128 128"
      aria-hidden="true"
      className="block h-full w-full select-none"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0.18" y2="1">
          <stop offset="0%" stopColor={spec.topColor} />
          <stop offset="100%" stopColor={spec.bottomColor} />
        </linearGradient>
      </defs>
      {/* Squircle tile body */}
      <rect x="2" y="2" width="124" height="124" rx="26" fill={`url(#${gradId})`} />
      {/* Subtle top-edge specular sheen */}
      <rect
        x="4.5"
        y="4.5"
        width="119"
        height="119"
        rx="23.5"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="2.2"
      />
      {spec.glyph}
    </svg>
  );
}
