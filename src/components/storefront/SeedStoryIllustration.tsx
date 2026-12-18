import React, { useEffect, useState } from 'react';

export type SeedIllustrationType =
  | 'peanut'
  | 'sesame'
  | 'black-bean'
  | 'rice'
  | 'lotus-soy'
  | 'macadamia'
  | 'default';

export const SEED_STORY_GIF_MAP: Partial<
  Record<SeedIllustrationType, { src: string; alt: string }>
> = {
  peanut: {
    src: '/assets/aistudio/Gemini_Generated_Gif__4__ada84b29.gif',
    alt: 'Minh họa động Lạc Đỏ Quê Nhà trên cánh đồng Tràng Xá',
  },
  sesame: {
    src: '/assets/aistudio/Gemini_Generated_Gif__2__2ab7d407.gif',
    alt: 'Minh họa động Hạt Vừng (Mè Vàng & Mè Đen) trên nương đồi Tràng Xá',
  },
  'black-bean': {
    src: '/assets/aistudio/Gemini_Generated_Gif_1f020408.gif',
    alt: 'Minh họa động Đỗ Đen Xanh Lòng trên vườn đồi Tràng Xá',
  },
  rice: {
    src: '/assets/aistudio/Gemini_Generated_Gif__6__89d953ea.gif',
    alt: 'Minh họa động Gạo Lứt & Nếp Quê trên cánh đồng lúa chín Tràng Xá',
  },
};

function normalizeVietnameseText(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function resolveSeedIllustrationType(
  seedName: string,
  tag?: string
): SeedIllustrationType {
  const combined = `${normalizeVietnameseText(seedName)} ${normalizeVietnameseText(tag || '')}`;
  if (
    combined.includes('lac do') ||
    combined.includes('cu lac') ||
    combined.includes('dau phong') ||
    /\blac\b/.test(combined)
  ) {
    return 'peanut';
  }
  if (
    combined.includes('vung') ||
    combined.includes('me vang') ||
    combined.includes('me den') ||
    /\bme\b/.test(combined)
  ) {
    return 'sesame';
  }
  if (
    combined.includes('do den') ||
    combined.includes('dau den') ||
    combined.includes('xanh long')
  ) {
    return 'black-bean';
  }
  if (
    combined.includes('gao lut') ||
    combined.includes('nep que') ||
    combined.includes('lua nep') ||
    combined.includes('gao')
  ) {
    return 'rice';
  }
  if (
    combined.includes('hat sen') ||
    combined.includes('do tuong') ||
    combined.includes('dau nanh') ||
    combined.includes('sen')
  ) {
    return 'lotus-soy';
  }
  if (
    combined.includes('mac ca') ||
    combined.includes('macca') ||
    combined.includes('macadamia')
  ) {
    return 'macadamia';
  }
  return 'default';
}

/* Người nông dân Việt Nam đội nón lá giản dị (tái sử dụng cho trung cảnh các bức tranh) */
const FarmerFigure: React.FC<{
  x: number;
  y: number;
  scale?: number;
  shirtColor?: string;
  action?: 'tend' | 'water' | 'basket';
  flip?: boolean;
}> = ({
  x,
  y,
  scale = 1,
  shirtColor = '#3B6E5C',
  action = 'tend',
  flip = false,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${flip ? -scale : scale}, ${scale})`}>
    {/* Bóng đổ dưới chân trên ruộng */}
    <ellipse cx="0" cy="24" rx="11" ry="3.2" fill="#14532D" opacity="0.22" />
    {/* Quần nâu đất / sẫm giản dị */}
    <path d="M-4 12 L-5 23 M3 12 L5 23" stroke="#3E2F26" strokeWidth="3.2" strokeLinecap="round" />
    {/* Áo bà ba lao động */}
    <path
      d="M-6 2 C-6 -2 6 -2 6 2 L8 13 C4 15 -4 15 -7 13 Z"
      fill={shirtColor}
      stroke="#1F2937"
      strokeWidth="0.6"
      strokeOpacity="0.35"
    />
    {/* Tay làm việc */}
    {action === 'water' ? (
      <g>
        <path d="M5 4 L12 8" stroke={shirtColor} strokeWidth="2.6" strokeLinecap="round" />
        {/* Bình tưới nước */}
        <rect x="10" y="6" width="8" height="6" rx="1.5" fill="#2F855A" />
        <path d="M18 8 L23 5" stroke="#2F855A" strokeWidth="1.5" strokeLinecap="round" />
        {/* Tia nước tưới lấp lánh */}
        <path d="M24 6 L27 12 M25 6 L29 10 M23 7 L25 13" stroke="#E0F2FE" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
      </g>
    ) : action === 'basket' ? (
      <g>
        <path d="M-5 4 L-11 9 M5 4 L10 9" stroke={shirtColor} strokeWidth="2.4" strokeLinecap="round" />
        {/* Thúng tre thu hoạch bên hông */}
        <path d="M7 9 L19 9 L17 16 C15 17 11 17 9 16 Z" fill="#D98A36" stroke="#7C3E11" strokeWidth="0.8" />
        <ellipse cx="13" cy="9" rx="6" ry="2" fill="#FDE68A" />
      </g>
    ) : (
      <path d="M4 4 L11 11 M-4 4 L-9 10" stroke={shirtColor} strokeWidth="2.4" strokeLinecap="round" />
    )}
    {/* Khuôn mặt cúi nhẹ */}
    <circle cx="0" cy="-2" r="3.4" fill="#E8B48A" />
    {/* Nón lá Việt Nam vàng rơm */}
    <path
      d="M-12 -3 L0 -12 L12 -3 Q0 -1 -12 -3 Z"
      fill="#F5D78E"
      stroke="#A16207"
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
    <path d="M-7 -5 Q0 -3.5 7 -5" stroke="#CA8A04" strokeWidth="0.6" opacity="0.7" />
  </g>
);

/* Hậu cảnh núi đồi trung du Tràng Xá, nắng sớm & cánh đồng rộng mở */
const TrangXaLandscapeBase: React.FC<{
  idPrefix: string;
  variant?: 'hills' | 'rice' | 'pond';
}> = ({ idPrefix, variant = 'hills' }) => (
  <>
    <defs>
      <linearGradient id={`${idPrefix}-sky`} x1="0" y1="0" x2="0" y2="118" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF7DC" />
        <stop offset="55%" stopColor="#FEF0C3" />
        <stop offset="100%" stopColor="#E6F7E2" />
      </linearGradient>
      <radialGradient id={`${idPrefix}-sun`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFFBEB" stopOpacity="1" />
        <stop offset="35%" stopColor="#FDE68A" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${idPrefix}-mtn-far`} x1="0" y1="36" x2="0" y2="105" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#94C5A8" />
        <stop offset="100%" stopColor="#C8E6CE" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-mtn-mid`} x1="0" y1="54" x2="0" y2="120" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#5FA374" />
        <stop offset="100%" stopColor="#8CC78C" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-field`} x1="0" y1="92" x2="0" y2="200" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={variant === 'rice' ? '#C7DF76' : '#8AD16E'} />
        <stop offset="52%" stopColor={variant === 'rice' ? '#9EC254' : '#56A954'} />
        <stop offset="100%" stopColor={variant === 'rice' ? '#5E8A36' : '#2E723C'} />
      </linearGradient>
      <linearGradient id={`${idPrefix}-mist`} x1="0" y1="78" x2="0" y2="112" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.58" />
        <stop offset="100%" stopColor="#FFFDF5" stopOpacity="0" />
      </linearGradient>
    </defs>

    {/* Bầu trời nắng sớm dịu nhẹ */}
    <rect x="0" y="0" width="400" height="200" fill={`url(#${idPrefix}-sky)`} />

    {/* Vầng nắng sớm & quầng sáng ấm */}
    <circle cx="318" cy="34" r="56" fill={`url(#${idPrefix}-sun)`} />
    <circle cx="318" cy="34" r="15" fill="#FFFDF2" opacity="0.92" />

    {/* Mây sớm bồng bềnh màu nước */}
    <path
      d="M44 30 C52 20 68 20 76 28 C84 22 98 24 102 32 C108 33 110 40 102 41 L42 41 C36 40 36 32 44 30 Z"
      fill="#FFFFFF"
      opacity="0.68"
    />
    <path
      d="M178 24 C184 18 196 18 202 23 C209 20 220 22 222 29 L174 29 C171 27 173 24 178 24 Z"
      fill="#FFFFFF"
      opacity="0.55"
    />
    {/* Đàn chim nhỏ bay ngang trời sớm */}
    <path d="M138 35 Q141 32 144 35 Q147 32 150 35" stroke="#4D7C5F" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.55" />
    <path d="M156 28 Q158.5 26 161 28 Q163.5 26 166 28" stroke="#4D7C5F" strokeWidth="1" strokeLinecap="round" fill="none" opacity="0.45" />

    {/* Dãy núi trung du Tràng Xá trùng điệp mờ xa */}
    <path
      d="M0 92 Q48 48 106 66 Q162 34 226 62 Q284 40 342 64 Q374 52 400 66 L400 118 L0 118 Z"
      fill={`url(#${idPrefix}-mtn-far)`}
      opacity="0.72"
    />
    {/* Đồi chè & sườn núi lớp giữa */}
    <path
      d="M0 100 Q64 68 134 86 Q204 62 276 84 Q340 66 400 84 L400 128 L0 128 Z"
      fill={`url(#${idPrefix}-mtn-mid)`}
      opacity="0.88"
    />
    {/* Sương sớm mỏng nhẹ lững lờ chân núi */}
    <rect x="0" y="78" width="400" height="32" fill={`url(#${idPrefix}-mist)`} />

    {/* Cánh đồng / ruộng vườn xanh mướt trải dài hút tầm mắt */}
    <path
      d="M0 104 Q110 92 215 102 Q315 110 400 98 L400 200 L0 200 Z"
      fill={`url(#${idPrefix}-field)`}
    />

    {/* Các đường luống / thửa ruộng tạo chiều sâu phối cảnh */}
    {variant === 'pond' ? (
      <>
        {/* Triền ruộng đỗ tương bên phải */}
        <path d="M210 104 Q305 112 400 102 L400 162 Q305 154 205 138 Z" fill="#6BB65B" opacity="0.72" />
        <path d="M224 114 Q312 121 400 113 M228 126 Q315 134 400 126 M236 138 Q318 147 400 140" stroke="#A7E081" strokeWidth="1.4" opacity="0.55" fill="none" />
        {/* Mặt nước đầm sen trong xanh bên trái & giữa */}
        <path
          d="M0 116 Q105 112 208 128 Q265 138 258 166 Q180 182 0 176 Z"
          fill="#62B6A5"
          opacity="0.78"
        />
        <path
          d="M12 128 Q105 124 196 138 Q232 146 218 162 Q130 170 12 164 Z"
          fill="#8FD5C3"
          opacity="0.58"
        />
        {/* Gợn nắng lấp lánh trên đầm sen */}
        <path d="M44 138 H92 M118 148 H172 M62 158 H114" stroke="#FFFDF2" strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
      </>
    ) : (
      <g fill="none" opacity="0.52">
        <path d="M0 114 Q120 104 240 115 Q325 122 400 112" stroke="#D9F99D" strokeWidth="1.6" />
        <path d="M0 128 Q130 118 260 130 Q335 137 400 128" stroke="#BEF264" strokeWidth="1.7" />
        <path d="M0 145 Q140 134 275 148 Q345 154 400 146" stroke={variant === 'rice' ? '#FDE68A' : '#86EFAC'} strokeWidth="1.8" />
        {/* Đường rãnh luống kéo về chân trời tạo chiều sâu */}
        <path d="M180 100 L65 180 M210 102 L155 186 M245 104 L265 186 M280 104 L365 178" stroke="#1E5631" strokeWidth="1.1" opacity="0.28" />
      </g>
    )}
  </>
);

interface SeedStoryIllustrationProps {
  seedName: string;
  tag?: string;
}

export const SeedStoryIllustration: React.FC<SeedStoryIllustrationProps> = ({
  seedName,
  tag,
}) => {
  const type = resolveSeedIllustrationType(seedName, tag);
  const gifEntry = SEED_STORY_GIF_MAP[type];
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [type]);

  const showAnimatedGif = Boolean(gifEntry && !imgFailed);

  return (
    <div
      className="relative w-full h-[192px] rounded-xl overflow-hidden bg-[#EAF7E6] ring-1 ring-inset ring-emerald-950/10 shadow-xs select-none"
      aria-hidden={showAnimatedGif ? undefined : true}
    >
      <div className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-105">
        {showAnimatedGif && gifEntry ? (
          <img
            src={gifEntry.src}
            alt={gifEntry.alt}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center block"
          />
        ) : (
          <>
        {/* 1. LẠC ĐỎ QUÊ NHÀ */}
        {type === 'peanut' && (
          <svg
            viewBox="0 0 400 200"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full block"
          >
            <TrangXaLandscapeBase idPrefix="hltx-p" variant="hills" />
            <defs>
              <linearGradient id="hltx-p-soil" x1="0" y1="146" x2="0" y2="200" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#B87A42" />
                <stop offset="55%" stopColor="#8C5324" />
                <stop offset="100%" stopColor="#5D3314" />
              </linearGradient>
              <linearGradient id="hltx-p-shell" x1="172" y1="128" x2="275" y2="180" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F8DCA4" />
                <stop offset="55%" stopColor="#E1A85B" />
                <stop offset="100%" stopColor="#B37430" />
              </linearGradient>
              <linearGradient id="hltx-p-red" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#DF6681" />
                <stop offset="55%" stopColor="#AD2D4F" />
                <stop offset="100%" stopColor="#721831" />
              </linearGradient>
              <linearGradient id="hltx-p-leaf" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4ADE80" />
                <stop offset="100%" stopColor="#15803D" />
              </linearGradient>
            </defs>

            {/* Trung cảnh: 3 nông dân đội nón lá chăm sóc & thu hoạch ruộng lạc */}
            <FarmerFigure x={98} y={108} scale={0.78} shirtColor="#2E6B53" action="tend" />
            <FarmerFigure x={218} y={104} scale={0.72} shirtColor="#7C5E44" action="water" />
            <FarmerFigure x={324} y={110} scale={0.82} shirtColor="#3B6C82" action="basket" flip />

            {/* Tiền cảnh: Luống đất nâu ấm áp */}
            <path
              d="M0 156 Q96 140 208 152 Q310 162 400 148 L400 200 L0 200 Z"
              fill="url(#hltx-p-soil)"
            />
            <path
              d="M0 166 Q110 154 220 164 Q318 172 400 160"
              stroke="#D6A16B"
              strokeWidth="1.5"
              fill="none"
              opacity="0.45"
            />

            {/* Khóm cây lạc xanh tươi có hoa vàng nhỏ xinh bên trái */}
            <g>
              <path d="M58 178 C54 150 48 134 38 118" stroke="#166534" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M62 178 C66 148 76 130 92 116" stroke="#15803D" strokeWidth="2.6" strokeLinecap="round" fill="none" />
              <path d="M56 176 C40 160 22 154 10 158" stroke="#166534" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              {/* Cụm lá lạc 4 lá chét đặc trưng */}
              <ellipse cx="26" cy="128" rx="16" ry="9" transform="rotate(-28 26 128)" fill="url(#hltx-p-leaf)" />
              <ellipse cx="48" cy="116" rx="16" ry="9" transform="rotate(24 48 116)" fill="#22C55E" />
              <ellipse cx="76" cy="124" rx="17" ry="9.5" transform="rotate(-22 76 124)" fill="url(#hltx-p-leaf)" />
              <ellipse cx="98" cy="136" rx="16" ry="9" transform="rotate(18 98 136)" fill="#16A34A" />
              <ellipse cx="38" cy="148" rx="18" ry="9.5" transform="rotate(-12 38 148)" fill="#15803D" />
              <ellipse cx="78" cy="152" rx="18" ry="9.5" transform="rotate(14 78 152)" fill="#22C55E" />
              {/* Gân lá mảnh */}
              <path d="M16 132 L36 124 M39 112 L58 120 M66 128 L87 120 M88 133 L108 139" stroke="#DCFCE7" strokeWidth="1" opacity="0.7" />
              {/* Hoa lạc màu vàng tươi nhỏ xinh */}
              <g transform="translate(60, 134)">
                <circle cx="0" cy="-4" r="4.2" fill="#FDE047" />
                <circle cx="-4" cy="1" r="3.4" fill="#FACC15" />
                <circle cx="4" cy="1" r="3.4" fill="#FACC15" />
                <circle cx="0" cy="0" r="2" fill="#D97706" />
              </g>
              <g transform="translate(88, 114) scale(0.85)">
                <circle cx="0" cy="-4" r="4.2" fill="#FDE047" />
                <circle cx="-4" cy="1" r="3.4" fill="#FACC15" />
                <circle cx="4" cy="1" r="3.4" fill="#FACC15" />
                <circle cx="0" cy="0" r="2" fill="#D97706" />
              </g>
            </g>

            {/* Bóng đổ của củ lạc & hạt lạc đỏ trên nền đất ấm */}
            <ellipse cx="226" cy="182" rx="54" ry="8.5" fill="#3B1D08" opacity="0.34" />
            <ellipse cx="322" cy="184" rx="46" ry="7.5" fill="#3B1D08" opacity="0.32" />

            {/* Củ lạc vỏ vân sần nổi khối */}
            <g transform="rotate(-10 222 158)">
              <path
                d="M174 158 C174 140 193 132 209 138 C217 141 224 143 232 138 C248 130 270 137 272 156 C274 174 255 186 238 180 C228 177 221 175 213 180 C195 188 174 177 174 158 Z"
                fill="url(#hltx-p-shell)"
                stroke="#854D1A"
                strokeWidth="1.8"
              />
              {/* Vân sần mạng lưới nổi khối */}
              <path d="M185 145 Q208 153 224 148 Q245 143 262 150" stroke="#9A5D22" strokeWidth="1.2" opacity="0.58" fill="none" />
              <path d="M182 159 Q206 165 225 160 Q246 155 266 163" stroke="#9A5D22" strokeWidth="1.2" opacity="0.58" fill="none" />
              <path d="M188 172 Q208 176 225 171 Q245 168 260 173" stroke="#854D1A" strokeWidth="1.2" opacity="0.48" fill="none" />
              <path d="M198 137 Q194 159 200 180 M216 141 Q214 159 218 178 M238 138 Q236 158 240 179 M256 141 Q258 159 254 177" stroke="#9A5D22" strokeWidth="1.1" opacity="0.44" fill="none" />
              <path d="M188 142 C196 138 206 138 212 141 M236 139 C246 135 256 137 262 142" stroke="#FFF6E0" strokeWidth="2.4" strokeLinecap="round" opacity="0.72" fill="none" />
            </g>

            {/* 3 Hạt lạc đỏ vỏ lụa tím hồng căng mẩy bóng bẩy */}
            <g transform="rotate(14 300 170)">
              <ellipse cx="300" cy="170" rx="22" ry="14" fill="url(#hltx-p-red)" stroke="#5E1328" strokeWidth="1.4" />
              <path d="M286 165 C293 159 304 159 313 163" stroke="#FBCFE8" strokeWidth="2.6" strokeLinecap="round" opacity="0.72" fill="none" />
              <circle cx="280" cy="170" r="2.2" fill="#FDE68A" opacity="0.9" />
            </g>
            <g transform="rotate(-18 342 162)">
              <ellipse cx="342" cy="162" rx="20" ry="13" fill="url(#hltx-p-red)" stroke="#5E1328" strokeWidth="1.4" />
              <path d="M329 157 C336 152 346 152 353 156" stroke="#FCE7F3" strokeWidth="2.4" strokeLinecap="round" opacity="0.74" fill="none" />
              <circle cx="360" cy="162" r="2" fill="#FDE68A" opacity="0.9" />
            </g>
            <g transform="rotate(24 328 184)">
              <ellipse cx="328" cy="184" rx="16.5" ry="11" fill="url(#hltx-p-red)" stroke="#5E1328" strokeWidth="1.3" />
              <path d="M318 180 C324 176 332 176 338 179" stroke="#FBCFE8" strokeWidth="2" strokeLinecap="round" opacity="0.68" fill="none" />
            </g>
          </svg>
        )}

        {/* 2. HẠT VỪNG (MÈ VÀNG & MÈ ĐEN) */}
        {type === 'sesame' && (
          <svg
            viewBox="0 0 400 200"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full block"
          >
            <TrangXaLandscapeBase idPrefix="hltx-s" variant="hills" />
            <defs>
              <linearGradient id="hltx-s-pod" x1="250" y1="68" x2="310" y2="155" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#A7F3D0" />
                <stop offset="48%" stopColor="#22C55E" />
                <stop offset="100%" stopColor="#14532D" />
              </linearGradient>
              <linearGradient id="hltx-s-inner" x1="268" y1="74" x2="294" y2="148" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FEFCE8" />
                <stop offset="100%" stopColor="#FDE047" />
              </linearGradient>
              <linearGradient id="hltx-s-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#A16207" />
              </linearGradient>
            </defs>

            {/* Trung cảnh: 2 nông dân chăm sóc & thu hoạch vườn cây vừng */}
            <FarmerFigure x={136} y={114} scale={0.8} shirtColor="#4A6B4E" action="tend" />
            <FarmerFigure x={210} y={108} scale={0.74} shirtColor="#8C5A3C" action="basket" flip />

            {/* Khóm vừng vươn cao bên trái tạo khung tiền cảnh */}
            <g>
              <path d="M46 200 C48 152 54 114 60 72" stroke="#166534" strokeWidth="3.2" strokeLinecap="round" fill="none" />
              <path d="M52 146 C30 138 14 126 6 112 C28 114 44 126 52 142 Z" fill="#22C55E" />
              <path d="M55 124 C78 118 94 106 102 92 C82 96 66 106 56 120 Z" fill="#16A34A" />
              {/* Các quả nang vừng bám dọc thân */}
              <rect x="44" y="96" width="10" height="22" rx="5" transform="rotate(-14 49 107)" fill="#4ADE80" stroke="#14532D" strokeWidth="1.1" />
              <rect x="57" y="84" width="10" height="22" rx="5" transform="rotate(14 62 95)" fill="#22C55E" stroke="#14532D" strokeWidth="1.1" />
              <rect x="42" y="128" width="11" height="24" rx="5.5" transform="rotate(-12 47 140)" fill="#16A34A" stroke="#14532D" strokeWidth="1.1" />
              {/* Hoa vừng trắng phớt hồng thanh nhã trên ngọn */}
              <path d="M60 74 C52 66 54 56 62 56 C70 56 72 66 64 74 Z" fill="#FFFDF7" stroke="#F9A8D4" strokeWidth="1" />
              <circle cx="62" cy="65" r="2.2" fill="#F59E0B" />
            </g>

            {/* Cành vừng cận cảnh bên phải với QUẢ NANG TÁCH MỞ tự nhiên */}
            <g>
              <path d="M320 200 C312 162 296 130 284 70" stroke="#15803D" strokeWidth="3.6" strokeLinecap="round" fill="none" />
              {/* Lá vừng xanh mướt */}
              <path d="M300 148 C332 140 356 124 370 104 C340 108 314 122 302 142 Z" fill="#16A34A" />
              <path d="M308 140 Q334 124 362 108" stroke="#DCFCE7" strokeWidth="1.2" opacity="0.75" />
              <path d="M276 136 C248 128 228 114 218 98 C244 100 264 114 276 130 Z" fill="#22C55E" />

              {/* Quả nang vừng lớn tách mở để lộ hạt mè vàng & đen */}
              <g transform="rotate(-12 284 108)">
                <path
                  d="M284 62 C264 76 256 106 262 140 C268 149 276 152 284 152 C292 152 300 149 306 140 C312 106 304 76 284 62 Z"
                  fill="url(#hltx-s-pod)"
                  stroke="#14532D"
                  strokeWidth="1.8"
                />
                <path
                  d="M284 70 C273 86 270 112 274 140 C279 146 289 146 294 140 C298 112 295 86 284 70 Z"
                  fill="url(#hltx-s-inner)"
                  stroke="#A16207"
                  strokeWidth="1.2"
                />
                {/* Hạt mè vàng & mè đen xếp đều bên trong quả nang */}
                <ellipse cx="280" cy="86" rx="4.2" ry="6.2" transform="rotate(-12 280 86)" fill="url(#hltx-s-gold)" stroke="#92400E" strokeWidth="0.7" />
                <ellipse cx="289" cy="89" rx="4" ry="6" transform="rotate(14 289 89)" fill="#1E293B" />
                <ellipse cx="279" cy="101" rx="4.2" ry="6.2" transform="rotate(-8 279 101)" fill="#1E293B" />
                <ellipse cx="289" cy="104" rx="4.2" ry="6.2" transform="rotate(12 289 104)" fill="url(#hltx-s-gold)" stroke="#92400E" strokeWidth="0.7" />
                <ellipse cx="279" cy="117" rx="4.2" ry="6.2" transform="rotate(-10 279 117)" fill="url(#hltx-s-gold)" stroke="#92400E" strokeWidth="0.7" />
                <ellipse cx="289" cy="120" rx="4.2" ry="6.2" transform="rotate(10 289 120)" fill="#1E293B" />
                <ellipse cx="280" cy="133" rx="4" ry="5.8" fill="#1E293B" />
                <ellipse cx="289" cy="134" rx="4" ry="5.8" fill="url(#hltx-s-gold)" stroke="#92400E" strokeWidth="0.7" />
              </g>

              {/* Hạt mè vàng óng và mè đen bóng mượt rơi nhẹ trong nắng sớm */}
              <g>
                <ellipse cx="256" cy="158" rx="6.2" ry="3.8" transform="rotate(-24 256 158)" fill="url(#hltx-s-gold)" stroke="#92400E" strokeWidth="0.8" />
                <ellipse cx="272" cy="168" rx="6" ry="3.7" transform="rotate(18 272 168)" fill="#1E293B" />
                <ellipse cx="272" cy="167" rx="2" ry="0.8" transform="rotate(18 272 167)" fill="#CBD5E1" opacity="0.7" />
                <ellipse cx="242" cy="176" rx="6.5" ry="4" transform="rotate(-12 242 176)" fill="#1E293B" />
                <ellipse cx="242" cy="175" rx="2.2" ry="0.9" transform="rotate(-12 242 175)" fill="#CBD5E1" opacity="0.7" />
                <ellipse cx="262" cy="184" rx="6.8" ry="4.2" transform="rotate(10 262 184)" fill="url(#hltx-s-gold)" stroke="#92400E" strokeWidth="0.8" />
                <ellipse cx="286" cy="178" rx="6.5" ry="4" transform="rotate(-18 286 178)" fill="url(#hltx-s-gold)" stroke="#92400E" strokeWidth="0.8" />
                <ellipse cx="302" cy="186" rx="6.2" ry="3.8" transform="rotate(14 302 186)" fill="#1E293B" />
                <ellipse cx="218" cy="185" rx="6.2" ry="3.8" transform="rotate(-8 218 185)" fill="url(#hltx-s-gold)" stroke="#92400E" strokeWidth="0.8" />
                {/* Chấm sáng nắng sớm lấp lánh quanh hạt rơi */}
                <circle cx="248" cy="144" r="2.2" fill="#FEF08A" opacity="0.9" />
                <circle cx="318" cy="162" r="2" fill="#FFFFFF" opacity="0.85" />
                <circle cx="232" cy="160" r="1.6" fill="#FEF9C3" opacity="0.85" />
              </g>
            </g>
          </svg>
        )}

        {/* 3. ĐỖ ĐEN XANH LÒNG */}
        {type === 'black-bean' && (
          <svg
            viewBox="0 0 400 200"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full block"
          >
            <TrangXaLandscapeBase idPrefix="hltx-b" variant="hills" />
            <defs>
              <radialGradient id="hltx-b-dark" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="45%" stopColor="#1E293B" />
                <stop offset="100%" stopColor="#090D16" />
              </radialGradient>
              <radialGradient id="hltx-b-jade" cx="40%" cy="36%" r="65%">
                <stop offset="0%" stopColor="#A7F3D0" />
                <stop offset="55%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#059669" />
              </radialGradient>
              <linearGradient id="hltx-b-pod" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#3B2F4A" />
                <stop offset="60%" stopColor="#1E1B2E" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
            </defs>

            {/* Trung cảnh: 2 nông dân chăm sóc & hái đỗ đen trên luống xanh */}
            <FarmerFigure x={148} y={110} scale={0.76} shirtColor="#2B6B54" action="tend" />
            <FarmerFigure x={294} y={108} scale={0.78} shirtColor="#6E4E37" action="basket" flip />

            {/* Bụi cây đỗ đen xanh mướt bên trái với chùm quả đỗ chín đen nhánh */}
            <g>
              <path d="M12 200 C24 156 50 120 96 102" stroke="#14532D" strokeWidth="3.6" strokeLinecap="round" fill="none" />
              <path d="M44 148 C22 132 16 112 30 98 C48 106 56 124 44 148 Z" fill="#22C55E" />
              <path d="M62 128 C48 104 54 84 74 82 C84 98 80 116 62 128 Z" fill="#16A34A" />
              <path d="M88 112 C96 88 116 78 130 90 C124 108 106 118 88 112 Z" fill="#4ADE80" />
              <path d="M36 164 C16 160 6 146 10 132 C28 136 38 148 36 164 Z" fill="#15803D" />
              {/* Chùm quả đỗ chín đen nhánh buông rủ */}
              <path d="M64 126 C58 148 64 172 78 186 C86 184 88 176 80 164 C72 150 70 138 72 126 Z" fill="url(#hltx-b-pod)" stroke="#090D16" strokeWidth="1" />
              <path d="M84 114 C86 138 98 162 114 174 C120 170 120 162 110 150 C98 138 92 126 92 114 Z" fill="url(#hltx-b-pod)" stroke="#090D16" strokeWidth="1" />
              <path d="M74 134 C72 152 80 170 94 182" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" opacity="0.45" fill="none" />
              <path d="M92 124 C95 142 104 156 114 166" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" opacity="0.45" fill="none" />
            </g>

            {/* Thảm lá xanh tiền cảnh phía dưới phải làm nền đỡ hạt đỗ */}
            <path d="M168 184 C205 148 310 144 400 166 L400 200 L152 200 Z" fill="#1F6F3D" />
            <path d="M192 178 C240 160 322 158 396 174" stroke="#86EFAC" strokeWidth="1.4" opacity="0.45" fill="none" />

            {/* Bóng đổ của cụm hạt đỗ */}
            <ellipse cx="272" cy="186" rx="74" ry="9" fill="#052E16" opacity="0.38" />

            {/* Vài hạt đỗ đen nguyên bóng bẩy */}
            <g transform="rotate(-18 216 170)">
              <ellipse cx="216" cy="170" rx="20" ry="13.5" fill="url(#hltx-b-dark)" />
              <path d="M205 164 C211 159 221 159 228 163" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" fill="none" />
              <ellipse cx="217" cy="179" rx="5" ry="1.9" fill="#F8FAFC" opacity="0.92" />
            </g>
            <g transform="rotate(20 332 172)">
              <ellipse cx="332" cy="172" rx="19" ry="13" fill="url(#hltx-b-dark)" />
              <path d="M322 166 C328 162 337 162 343 166" stroke="#94A3B8" strokeWidth="2.3" strokeLinecap="round" opacity="0.7" fill="none" />
              <ellipse cx="331" cy="180" rx="4.6" ry="1.7" fill="#F8FAFC" opacity="0.92" />
            </g>
            <g transform="rotate(-8 312 148)">
              <ellipse cx="312" cy="148" rx="16.5" ry="11.5" fill="url(#hltx-b-dark)" />
              <path d="M303 143 C309 139 317 139 322 142" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" opacity="0.7" fill="none" />
              <ellipse cx="312" cy="156" rx="4" ry="1.5" fill="#F8FAFC" opacity="0.92" />
            </g>

            {/* Hạt đỗ đen trung tâm TÁCH ĐÔI lộ lõi XANH NGỌC BÍCH rạng rỡ */}
            <g transform="rotate(-6 272 166)">
              <ellipse cx="272" cy="166" rx="28" ry="20.5" fill="#0F172A" stroke="#064E3B" strokeWidth="1.5" />
              <ellipse cx="272" cy="166" rx="23.5" ry="16.5" fill="url(#hltx-b-jade)" />
              <path d="M252 166 Q272 163 292 166" stroke="#047857" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" fill="none" />
              <ellipse cx="265" cy="159" rx="9" ry="3.8" fill="#ECFDF5" opacity="0.6" />
              <ellipse cx="272" cy="184" rx="5.8" ry="2" fill="#FFFFFF" opacity="0.95" />
            </g>
          </svg>
        )}

        {/* 4. GẠO LỨT & NẾP QUÊ */}
        {type === 'rice' && (
          <svg
            viewBox="0 0 400 200"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full block"
          >
            <TrangXaLandscapeBase idPrefix="hltx-r" variant="rice" />
            <defs>
              <linearGradient id="hltx-r-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
              <linearGradient id="hltx-r-brown" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#C87246" />
                <stop offset="58%" stopColor="#9A4220" />
                <stop offset="100%" stopColor="#69260E" />
              </linearGradient>
              <linearGradient id="hltx-r-white" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="70%" stopColor="#FFFDF2" />
                <stop offset="100%" stopColor="#E4D7B7" />
              </linearGradient>
            </defs>

            {/* Trung cảnh: 3 nông dân gặt lúa chín trên cánh đồng vàng ươm */}
            <FarmerFigure x={122} y={108} scale={0.76} shirtColor="#5E6E46" action="tend" />
            <FarmerFigure x={224} y={104} scale={0.72} shirtColor="#8A5A36" action="basket" />
            <FarmerFigure x={316} y={110} scale={0.8} shirtColor="#376E59" action="tend" flip />

            {/* Bông lúa chín vàng uốn cong trĩu hạt vươn từ bên trái */}
            <g>
              <path d="M18 200 C24 140 58 96 138 78" stroke="#B45309" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M36 200 C46 154 78 122 154 108" stroke="#CA8A04" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <path d="M8 188 C4 146 18 110 46 86 C26 116 20 148 24 188 Z" fill="#4D7C0F" opacity="0.82" />
              {/* Các hạt thóc chín vàng trên bông chính */}
              <ellipse cx="62" cy="112" rx="9" ry="4.6" transform="rotate(-48 62 112)" fill="url(#hltx-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="78" cy="100" rx="9.2" ry="4.7" transform="rotate(-38 78 100)" fill="url(#hltx-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="95" cy="90" rx="9.2" ry="4.7" transform="rotate(-26 95 90)" fill="url(#hltx-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="114" cy="83" rx="9" ry="4.6" transform="rotate(-16 114 83)" fill="url(#hltx-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="132" cy="80" rx="8.5" ry="4.4" transform="rotate(-6 132 80)" fill="url(#hltx-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="82" cy="116" rx="9" ry="4.6" transform="rotate(-24 82 116)" fill="url(#hltx-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="101" cy="106" rx="9" ry="4.6" transform="rotate(-14 101 106)" fill="url(#hltx-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="120" cy="99" rx="8.8" ry="4.5" transform="rotate(-6 120 99)" fill="url(#hltx-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="138" cy="96" rx="8.4" ry="4.3" transform="rotate(4 138 96)" fill="url(#hltx-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              <ellipse cx="152" cy="108" rx="8.4" ry="4.3" transform="rotate(10 152 108)" fill="url(#hltx-r-gold)" stroke="#92400E" strokeWidth="0.9" />
              {/* Râu lúa mảnh óng ánh */}
              <path d="M140 78 L156 73 M146 95 L162 94 M160 108 L175 110" stroke="#F59E0B" strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />
            </g>

            {/* Nền lá chuối/mẹt rơm ấm bên phải đỡ nắm gạo lứt & nếp quê */}
            <path d="M168 188 Q265 144 400 158 L400 200 L152 200 Z" fill="#C68E45" />
            <path d="M180 182 Q272 154 396 168" stroke="#FDE68A" strokeWidth="1.3" opacity="0.5" fill="none" />
            <ellipse cx="288" cy="182" rx="86" ry="12" fill="#78350F" opacity="0.28" />

            {/* Nắm hạt gạo lứt nâu đỏ đan xen hạt nếp trắng tròn mẩy */}
            <g>
              {/* Gạo lứt nâu đỏ */}
              <ellipse cx="222" cy="176" rx="15" ry="6.8" transform="rotate(-18 222 176)" fill="url(#hltx-r-brown)" stroke="#5E230E" strokeWidth="1" />
              <path d="M213 173 Q222 170 231 172" stroke="#FDBA74" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" fill="none" />

              <ellipse cx="262" cy="166" rx="15.5" ry="7" transform="rotate(14 262 166)" fill="url(#hltx-r-brown)" stroke="#5E230E" strokeWidth="1" />
              <path d="M253 163 Q262 162 271 165" stroke="#FDBA74" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" fill="none" />

              <ellipse cx="308" cy="178" rx="15" ry="6.8" transform="rotate(-14 308 178)" fill="url(#hltx-r-brown)" stroke="#5E230E" strokeWidth="1" />
              <path d="M299 175 Q308 172 317 174" stroke="#FDBA74" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" fill="none" />

              <ellipse cx="352" cy="168" rx="14.5" ry="6.6" transform="rotate(20 352 168)" fill="url(#hltx-r-brown)" stroke="#5E230E" strokeWidth="1" />
              <path d="M343 165 Q352 164 360 167" stroke="#FDBA74" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" fill="none" />

              {/* Hạt nếp trắng tròn mẩy */}
              <ellipse cx="246" cy="184" rx="13" ry="8.4" transform="rotate(12 246 184)" fill="url(#hltx-r-white)" stroke="#C2B18C" strokeWidth="1.2" />
              <ellipse cx="242" cy="180" rx="5" ry="2" transform="rotate(12 242 180)" fill="#FFFFFF" />

              <ellipse cx="288" cy="164" rx="13.5" ry="8.6" transform="rotate(-12 288 164)" fill="url(#hltx-r-white)" stroke="#C2B18C" strokeWidth="1.2" />
              <ellipse cx="284" cy="160" rx="5.2" ry="2.1" transform="rotate(-12 284 160)" fill="#FFFFFF" />

              <ellipse cx="328" cy="162" rx="12.5" ry="8" transform="rotate(18 328 162)" fill="url(#hltx-r-white)" stroke="#C2B18C" strokeWidth="1.2" />
              <ellipse cx="324" cy="159" rx="4.6" ry="1.8" transform="rotate(18 324 159)" fill="#FFFFFF" />

              <ellipse cx="348" cy="185" rx="13" ry="8.4" transform="rotate(-8 348 185)" fill="url(#hltx-r-white)" stroke="#C2B18C" strokeWidth="1.2" />
              <ellipse cx="344" cy="181" rx="4.8" ry="1.9" transform="rotate(-8 344 181)" fill="#FFFFFF" />
            </g>
          </svg>
        )}

        {/* 5. HẠT SEN & ĐỖ TƯƠNG */}
        {type === 'lotus-soy' && (
          <svg
            viewBox="0 0 400 200"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full block"
          >
            <TrangXaLandscapeBase idPrefix="hltx-l" variant="pond" />
            <defs>
              <linearGradient id="hltx-l-pod" x1="65" y1="108" x2="140" y2="178" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#86EFAC" />
                <stop offset="55%" stopColor="#22C55E" />
                <stop offset="100%" stopColor="#14532D" />
              </linearGradient>
              <radialGradient id="hltx-l-seed" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="68%" stopColor="#FEF3C7" />
                <stop offset="100%" stopColor="#D6B46E" />
              </radialGradient>
              <radialGradient id="hltx-l-soy" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </radialGradient>
              <linearGradient id="hltx-l-soypod" x1="250" y1="130" x2="345" y2="172" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#BEF264" />
                <stop offset="60%" stopColor="#4ADE80" />
                <stop offset="100%" stopColor="#15803D" />
              </linearGradient>
            </defs>

            {/* Trung cảnh: 2 nông dân chăm sóc triền ruộng đỗ tương bên đầm sen */}
            <FarmerFigure x={278} y={108} scale={0.76} shirtColor="#2F6F55" action="tend" />
            <FarmerFigure x={346} y={114} scale={0.8} shirtColor="#8A5A36" action="basket" flip />

            {/* Lá sen xanh lớn trên mặt đầm */}
            <ellipse cx="62" cy="166" rx="46" ry="15" fill="#16A34A" opacity="0.86" />
            <ellipse cx="62" cy="165" rx="40" ry="12" fill="#22C55E" opacity="0.65" />
            <path d="M62 165 L26 160 M62 165 L40 174 M62 165 L96 162 M62 165 L82 174" stroke="#86EFAC" strokeWidth="1" opacity="0.6" />

            {/* Hoa sen hồng phấn nở dịu bên đài sen */}
            <g transform="translate(52, 134)">
              <path d="M0 16 C-18 6 -24 -8 -12 -14 C-4 -10 0 2 0 16 Z" fill="#F9A8D4" />
              <path d="M0 16 C18 6 24 -8 12 -14 C4 -10 0 2 0 16 Z" fill="#F9A8D4" />
              <path d="M0 16 C-12 2 -12 -16 0 -22 C12 -16 12 2 0 16 Z" fill="#FBCFE8" />
              <path d="M0 14 C-6 2 -6 -10 0 -15 C6 -10 6 2 0 14 Z" fill="#FCE7F3" />
            </g>

            {/* Đài sen xanh tươi đầy hạt sen tròn trắng ngần */}
            <path d="M126 164 C122 178 118 190 112 200" stroke="#14532D" strokeWidth="4.2" strokeLinecap="round" />
            <g transform="rotate(-10 128 134)">
              <path d="M88 122 C94 152 112 170 128 170 C144 170 162 152 168 122 Z" fill="url(#hltx-l-pod)" stroke="#14532D" strokeWidth="1.6" />
              <ellipse cx="128" cy="122" rx="40" ry="15" fill="#4ADE80" stroke="#14532D" strokeWidth="1.5" />
              <ellipse cx="128" cy="122" rx="34" ry="11.5" fill="#15803D" opacity="0.45" />
              <circle cx="108" cy="120" r="7.4" fill="url(#hltx-l-seed)" stroke="#9A7B3A" strokeWidth="1" />
              <circle cx="128" cy="116" r="7.8" fill="url(#hltx-l-seed)" stroke="#9A7B3A" strokeWidth="1" />
              <circle cx="148" cy="120" r="7.4" fill="url(#hltx-l-seed)" stroke="#9A7B3A" strokeWidth="1" />
              <circle cx="117" cy="127" r="7.2" fill="url(#hltx-l-seed)" stroke="#9A7B3A" strokeWidth="1" />
              <circle cx="139" cy="127" r="7.2" fill="url(#hltx-l-seed)" stroke="#9A7B3A" strokeWidth="1" />
            </g>

            {/* Bờ đất xanh ấm bên phải đặt quả và hạt đỗ tương vàng ươm */}
            <path d="M188 192 Q285 152 400 166 L400 200 L176 200 Z" fill="#3D7A43" />
            <ellipse cx="292" cy="184" rx="76" ry="9" fill="#14532D" opacity="0.34" />

            {/* Quả đỗ tương xanh mập mạp */}
            <g transform="rotate(-14 274 156)">
              <path
                d="M236 156 C240 144 256 142 268 147 C278 142 294 142 304 148 C312 152 314 162 304 167 C292 172 278 170 268 166 C256 171 238 168 236 156 Z"
                fill="url(#hltx-l-soypod)"
                stroke="#166534"
                strokeWidth="1.5"
              />
              <circle cx="255" cy="157" r="7.5" fill="#86EFAC" opacity="0.45" />
              <circle cx="278" cy="156" r="7.5" fill="#86EFAC" opacity="0.45" />
              <circle cx="298" cy="157" r="6.8" fill="#86EFAC" opacity="0.45" />
            </g>

            {/* Hạt sen trắng ngần rơi cạnh cụm hạt đỗ tương vàng ươm tròn trịa */}
            <g>
              <circle cx="212" cy="182" r="11.5" fill="url(#hltx-l-seed)" stroke="#9A7B3A" strokeWidth="1.1" />
              <circle cx="208" cy="178" r="3.4" fill="#FFFFFF" opacity="0.85" />
              <circle cx="236" cy="186" r="10.5" fill="url(#hltx-l-seed)" stroke="#9A7B3A" strokeWidth="1.1" />
              <circle cx="233" cy="182" r="3" fill="#FFFFFF" opacity="0.85" />

              <circle cx="282" cy="178" r="14" fill="url(#hltx-l-soy)" stroke="#92400E" strokeWidth="1.2" />
              <ellipse cx="277" cy="173" rx="4.5" ry="2.4" transform="rotate(-24 277 173)" fill="#FFFBEB" opacity="0.78" />
              <ellipse cx="288" cy="184" rx="3.2" ry="1.3" transform="rotate(-26 288 184)" fill="#78350F" opacity="0.65" />

              <circle cx="316" cy="174" r="13.5" fill="url(#hltx-l-soy)" stroke="#92400E" strokeWidth="1.2" />
              <ellipse cx="311" cy="169" rx="4.2" ry="2.2" transform="rotate(-24 311 169)" fill="#FFFBEB" opacity="0.78" />

              <circle cx="344" cy="183" r="12.5" fill="url(#hltx-l-soy)" stroke="#92400E" strokeWidth="1.2" />
              <ellipse cx="340" cy="179" rx="3.8" ry="2" transform="rotate(-20 340 179)" fill="#FFFBEB" opacity="0.78" />
            </g>
          </svg>
        )}

        {/* 6. HẠT MẮC CA ĐỒI TRÀNG XÁ */}
        {type === 'macadamia' && (
          <svg
            viewBox="0 0 400 200"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full block"
          >
            <TrangXaLandscapeBase idPrefix="hltx-m" variant="hills" />
            <defs>
              <radialGradient id="hltx-m-husk" cx="35%" cy="30%" r="72%">
                <stop offset="0%" stopColor="#86EFAC" />
                <stop offset="52%" stopColor="#22C55E" />
                <stop offset="100%" stopColor="#14532D" />
              </radialGradient>
              <radialGradient id="hltx-m-shell" cx="34%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#C47D44" />
                <stop offset="48%" stopColor="#7C3F19" />
                <stop offset="100%" stopColor="#3B1A08" />
              </radialGradient>
              <radialGradient id="hltx-m-kernel" cx="34%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="58%" stopColor="#FEF3C7" />
                <stop offset="100%" stopColor="#D6B16A" />
              </radialGradient>
              <linearGradient id="hltx-m-leaf" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#4ADE80" />
                <stop offset="58%" stopColor="#16A34A" />
                <stop offset="100%" stopColor="#14532D" />
              </linearGradient>
            </defs>

            {/* Trung cảnh: nông dân thu hái mắc ca trên triền đồi xóm Là Bo */}
            <FarmerFigure x={126} y={112} scale={0.78} shirtColor="#2F6F55" action="basket" />
            <FarmerFigure x={212} y={108} scale={0.73} shirtColor="#8A5A36" action="tend" flip />

            {/* Tán lá & cành mắc ca vươn từ góc trái */}
            <path
              d="M-6 142 C46 122 96 112 148 124"
              stroke="#5C3A21"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
            />
            <g>
              <path d="M22 132 C8 106 16 78 38 72 C48 96 42 122 22 132 Z" fill="url(#hltx-m-leaf)" stroke="#14532D" strokeWidth="1" />
              <path d="M22 132 L34 80" stroke="#86EFAC" strokeWidth="1" opacity="0.7" />
              <path d="M62 124 C56 96 74 74 96 76 C98 100 84 120 62 124 Z" fill="url(#hltx-m-leaf)" stroke="#14532D" strokeWidth="1" />
              <path d="M62 124 L89 82" stroke="#86EFAC" strokeWidth="1" opacity="0.7" />
              <path d="M104 120 C112 96 134 88 152 98 C142 118 122 126 104 120 Z" fill="#22C55E" stroke="#14532D" strokeWidth="1" />
              <path d="M46 132 C24 144 12 162 20 176 C44 170 58 152 46 132 Z" fill="#15803D" stroke="#14532D" strokeWidth="1" />
            </g>

            {/* Quả mắc ca còn lớp vỏ xanh nứt nhẹ lộ hạt nâu bóng */}
            <g transform="translate(88, 146)">
              <circle cx="0" cy="0" r="22" fill="url(#hltx-m-husk)" stroke="#14532D" strokeWidth="1.5" />
              <path d="M-4 -20 C8 -8 10 8 -2 20 C12 16 20 8 20 -2 C20 -12 10 -20 -4 -20 Z" fill="#14532D" opacity="0.28" />
              <ellipse cx="4" cy="1" rx="13" ry="15" fill="url(#hltx-m-shell)" stroke="#3B1A08" strokeWidth="1.2" />
              <ellipse cx="0" cy="-5" rx="4.2" ry="2.2" transform="rotate(-24 0 -5)" fill="#FDE68A" opacity="0.45" />
            </g>

            {/* Gò đất ấm tiền cảnh nâng đỡ chùm hạt mắc ca */}
            <path d="M136 196 Q268 148 400 166 L400 200 L120 200 Z" fill="#2F6A3B" />
            <ellipse cx="268" cy="186" rx="108" ry="11" fill="#14532D" opacity="0.34" />

            {/* Hạt mắc ca nguyên vỏ nâu bóng (trái cụm) */}
            <g>
              <circle cx="192" cy="172" r="21" fill="url(#hltx-m-shell)" stroke="#3B1A08" strokeWidth="1.5" />
              <path d="M174 167 Q192 178 211 169" stroke="#291105" strokeWidth="1.6" fill="none" opacity="0.72" />
              <ellipse cx="185" cy="162" rx="6.2" ry="3.2" transform="rotate(-26 185 162)" fill="#FDE68A" opacity="0.42" />
              <circle cx="204" cy="180" r="3" fill="#4A210B" opacity="0.7" />
            </g>

            {/* Hạt mắc ca nứt đôi lộ trọn nhân trắng kem béo ngậy (trung tâm nổi bật) */}
            <g>
              {/* Nửa vỏ nâu sau */}
              <path
                d="M236 154 C244 136 274 134 286 152 C292 166 284 184 264 188 C244 190 230 174 236 154 Z"
                fill="url(#hltx-m-shell)"
                stroke="#3B1A08"
                strokeWidth="1.6"
              />
              {/* Lòng vỏ sáng ấm */}
              <ellipse cx="264" cy="164" rx="19" ry="18" fill="#A16236" />
              {/* Nhân mắc ca trắng ngà tròn đầy */}
              <circle cx="266" cy="165" r="16.5" fill="url(#hltx-m-kernel)" stroke="#B8914B" strokeWidth="1.2" />
              <path d="M254 162 Q266 170 278 160" stroke="#D6B16A" strokeWidth="1.1" fill="none" opacity="0.75" />
              <ellipse cx="260" cy="157" rx="5.2" ry="2.8" transform="rotate(-22 260 157)" fill="#FFFFFF" opacity="0.88" />
              {/* Mảnh vỏ nứt bên dưới */}
              <path
                d="M234 176 C244 190 268 194 284 184 C272 196 246 196 234 176 Z"
                fill="#59280E"
                stroke="#3B1A08"
                strokeWidth="1.2"
              />
            </g>

            {/* Hạt mắc ca thứ hai phía sau phải + nhân rời tròn trịa */}
            <g>
              <circle cx="326" cy="164" r="19" fill="url(#hltx-m-shell)" stroke="#3B1A08" strokeWidth="1.5" />
              <path d="M309 162 Q326 171 344 161" stroke="#291105" strokeWidth="1.6" fill="none" opacity="0.72" />
              <ellipse cx="320" cy="155" rx="5.5" ry="2.8" transform="rotate(-24 320 155)" fill="#FDE68A" opacity="0.4" />

              {/* Nhân mắc ca tách vỏ lăn phía trước */}
              <circle cx="308" cy="183" r="12.5" fill="url(#hltx-m-kernel)" stroke="#B8914B" strokeWidth="1.1" />
              <ellipse cx="304" cy="178" rx="4" ry="2.2" transform="rotate(-24 304 178)" fill="#FFFFFF" opacity="0.88" />
              <circle cx="356" cy="181" r="11" fill="url(#hltx-m-kernel)" stroke="#B8914B" strokeWidth="1.1" />
              <ellipse cx="352" cy="177" rx="3.4" ry="1.8" transform="rotate(-22 352 177)" fill="#FFFFFF" opacity="0.86" />
            </g>
          </svg>
        )}

        {/* 7. MẶC ĐỊNH CHO CÂU CHUYỆN MỚI DO ADMIN THÊM */}
        {type === 'default' && (
          <svg
            viewBox="0 0 400 200"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full block"
          >
            <TrangXaLandscapeBase idPrefix="hltx-d" variant="hills" />
            <defs>
              <linearGradient id="hltx-d-basket" x1="215" y1="138" x2="345" y2="194" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F6C36F" />
                <stop offset="55%" stopColor="#D68632" />
                <stop offset="100%" stopColor="#8F4C14" />
              </linearGradient>
              <linearGradient id="hltx-d-sprout" x1="255" y1="84" x2="310" y2="136" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#4ADE80" />
                <stop offset="100%" stopColor="#15803D" />
              </linearGradient>
            </defs>

            {/* Trung cảnh: 3 nông dân thu hoạch mùa màng trên vườn nông sản xanh tươi */}
            <FarmerFigure x={82} y={114} scale={0.82} shirtColor="#2E6B53" action="basket" />
            <FarmerFigure x={166} y={108} scale={0.75} shirtColor="#7E563A" action="water" />
            <FarmerFigure x={252} y={106} scale={0.72} shirtColor="#3B6C82" action="tend" flip />

            {/* Bụi cây xanh mướt góc trái */}
            <path d="M0 156 Q44 138 88 158 L88 200 L0 200 Z" fill="#1F6F3D" />
            <path d="M18 168 C24 142 46 130 62 138 C54 156 36 168 18 168 Z" fill="#4ADE80" />
            <path d="M46 174 C58 152 80 144 96 154 C84 170 64 178 46 174 Z" fill="#22C55E" />

            {/* Tiền cảnh: Giỏ tre đầy ắp các loại hạt ngũ cốc & mầm xanh */}
            <ellipse cx="282" cy="192" rx="74" ry="8.5" fill="#14532D" opacity="0.34" />
            {/* Mầm xanh vươn lên giữa giỏ */}
            <g>
              <path d="M282 142 C282 124 282 112 282 102" stroke="#15803D" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M282 114 C264 96 244 96 238 108 C250 120 268 122 282 114 Z" fill="url(#hltx-d-sprout)" />
              <path d="M282 108 C298 86 320 84 326 98 C314 112 296 116 282 108 Z" fill="#22C55E" />
            </g>
            {/* Các loại hạt đầy ắp miệng giỏ */}
            <g>
              <ellipse cx="242" cy="144" rx="13" ry="9" fill="#B43557" stroke="#6E1830" strokeWidth="1" />
              <ellipse cx="262" cy="139" rx="12" ry="8.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1" />
              <ellipse cx="284" cy="141" rx="13" ry="9" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
              <ellipse cx="284" cy="141" rx="7" ry="4.5" fill="#34D399" />
              <ellipse cx="306" cy="139" rx="12" ry="8.5" fill="#FEF3C7" stroke="#B48A3E" strokeWidth="1" />
              <ellipse cx="324" cy="144" rx="12.5" ry="8.5" fill="#A15532" stroke="#6E2A12" strokeWidth="1" />
            </g>
            {/* Thân giỏ mây tre đan */}
            <path
              d="M222 146 L342 146 L328 184 C324 191 314 193 282 193 C250 193 240 191 236 184 Z"
              fill="url(#hltx-d-basket)"
              stroke="#7C3E11"
              strokeWidth="1.8"
            />
            <rect x="218" y="141" width="128" height="9" rx="4.5" fill="#E8A950" stroke="#7C3E11" strokeWidth="1.5" />
            <path d="M230 161 H334 M236 175 H328" stroke="#7C3E11" strokeWidth="1.2" opacity="0.52" />
            <path d="M252 150 L256 190 M282 150 L282 192 M312 150 L308 190" stroke="#7C3E11" strokeWidth="1.2" opacity="0.46" />
          </svg>
        )}
          </>
        )}
      </div>

      {/* Viền ánh sáng dịu ở mép dưới tạo độ sâu tranh vẽ */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-emerald-950/15 to-transparent" />
    </div>
  );
};

export default SeedStoryIllustration;
