import type { ComponentType, ReactNode } from "react";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";

/**
 * FinTrack Mobile — Custom Category Icons (34 íconos)
 *
 * Sistema duotono geométrico en react-native-svg, viewBox 24x24, margen de seguridad de 2px.
 * - Trazo: color explícito, 1.75, round caps / round joins.
 * - Relleno de profundidad: color explícito @ 0.15 opacity, sin trazo.
 */

export interface MobileCategoryIconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export type MobileCategoryIconComponent = ComponentType<MobileCategoryIconProps>;

function IconSvg({
  size = 24,
  color = "#000000",
  strokeWidth = 1.75,
  children,
}: MobileCategoryIconProps & { children: ReactNode }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <G
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </G>
    </Svg>
  );
}

// --- Lote 1 ---

export const UtensilsIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path d="M5 3h4v4a2 2 0 0 1-4 0Z" fill={color} fillOpacity={0.15} stroke="none" />
    <Path
      d="M17 3c-2 1-3 3.5-3 6.5 0 1.8 1.2 3 3 3Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M5 3v4a2 2 0 0 0 4 0V3M7 3v18" />
    <Path d="M17 21V3c-2 1-3 3.5-3 6.5 0 1.8 1.2 3 3 3" />
  </IconSvg>
);

export const ShoppingCartIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M6 8h14l-2.1 6.52a1 1 0 0 1-.98.78H8.3a1 1 0 0 1-1-.8Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M3 4h2.2l2.1 10.5a1 1 0 0 0 1 .8h8.62a1 1 0 0 0 .98-.78L20 8H6" />
    <Circle cx={9} cy={19.5} r={1.25} />
    <Circle cx={16.5} cy={19.5} r={1.25} />
  </IconSvg>
);

export const CoffeeIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M4 10h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M4 10h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z" />
    <Path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16" />
    <Path d="M8 3c-1 1.2 1 2.3 0 3.5M12 3c-1 1.2 1 2.3 0 3.5" />
  </IconSvg>
);

export const CarIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M3 17v-3a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v3Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M5.5 17H3v-3a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v3h-2.5M9.5 17h5" />
    <Path d="M6.5 11l1.6-3.3a2 2 0 0 1 1.8-1.2h4.2a2 2 0 0 1 1.8 1.2L17.5 11M12 6.5V11" />
    <Circle cx={7.5} cy={17} r={2} />
    <Circle cx={16.5} cy={17} r={2} />
  </IconSvg>
);

export const BusIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M5 12V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Rect x={5} y={3} width={14} height={15} rx={3} />
    <Path d="M5 12h14M9 7h6" />
    <Path d="M8.5 15h.01M15.5 15h.01" />
    <Path d="M8 18v3M16 18v3" />
  </IconSvg>
);

export const FuelIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12" />
    <Rect x={7} y={6} width={4} height={4} rx={1} />
    <Path d="M14 9h2a2 2 0 0 1 2 2v5a1.75 1.75 0 0 0 3.5 0V8l-2.5-2.5" />
  </IconSvg>
);

export const ZapIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M13 2.5L4.5 13.5H11l-1 8 8.5-11H12Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M13 2.5L4.5 13.5H11l-1 8 8.5-11H12Z" />
  </IconSvg>
);

export const WifiIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M8.46 16.46a5 5 0 0 1 7.08 0L12 20Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M8.46 16.46a5 5 0 0 1 7.08 0" />
    <Path d="M5.64 13.64a9 9 0 0 1 12.72 0" />
    <Path d="M2.81 10.81a13 13 0 0 1 18.38 0" />
    <Path d="M12 20h.01" />
  </IconSvg>
);

export const HomeIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M4 10.2L12 3.5l8 6.7V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M4 10.2L12 3.5l8 6.7V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />
    <Path d="M10 21v-4a2 2 0 0 1 4 0v4" />
  </IconSvg>
);

// --- Lote 2 ---

export const FilmIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path d="M8 4h8v16H8Z" fill={color} fillOpacity={0.15} stroke="none" />
    <Rect x={3} y={4} width={18} height={16} rx={3} />
    <Path d="M8 4v16M16 4v16" />
    <Path d="M3 9h5M3 15h5M16 9h5M16 15h5" />
  </IconSvg>
);

export const Gamepad2Icon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M7.5 7h9a4.5 4.5 0 0 1 4.4 3.6l.6 3.4a3 3 0 0 1-5.2 2.4L14.8 14.5H9.2l-1.5 1.9A3 3 0 0 1 2.5 14l.6-3.4A4.5 4.5 0 0 1 7.5 7Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M7.5 7h9a4.5 4.5 0 0 1 4.4 3.6l.6 3.4a3 3 0 0 1-5.2 2.4L14.8 14.5H9.2l-1.5 1.9A3 3 0 0 1 2.5 14l.6-3.4A4.5 4.5 0 0 1 7.5 7Z" />
    <Path d="M7 10.5v3M5.5 12h3" />
    <Path d="M16 11h.01M18 13h.01" />
  </IconSvg>
);

export const MusicIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path d="M10 6.2l9-2.7v4l-9 2.7Z" fill={color} fillOpacity={0.15} stroke="none" />
    <Path d="M10 17.5V6.2l9-2.7V16M10 10.2l9-2.7" />
    <Circle cx={7.5} cy={17.5} r={2.5} />
    <Circle cx={16.5} cy={16} r={2.5} />
  </IconSvg>
);

export const HeartPulseIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M12 20.5C8.5 17.4 3 13.4 3 8.4 3 5.9 4.7 4 7.2 4c1.8 0 3.8 1.3 4.8 3.5C13 5.3 15 4 16.8 4 19.3 4 21 5.9 21 8.4c0 5-5.5 9-9 12.1Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M12 20.5C8.5 17.4 3 13.4 3 8.4 3 5.9 4.7 4 7.2 4c1.8 0 3.8 1.3 4.8 3.5C13 5.3 15 4 16.8 4 19.3 4 21 5.9 21 8.4c0 5-5.5 9-9 12.1Z" />
    <Path d="M6.5 12h3l1.5-3 2.5 6 1.5-3h2.5" />
  </IconSvg>
);

export const DumbbellIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Rect
      x={6}
      y={6.5}
      width={3}
      height={11}
      rx={1.5}
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Rect
      x={15}
      y={6.5}
      width={3}
      height={11}
      rx={1.5}
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Rect x={6} y={6.5} width={3} height={11} rx={1.5} />
    <Rect x={15} y={6.5} width={3} height={11} rx={1.5} />
    <Path d="M3 12h3M9 12h6M18 12h3M3 9.5v5M21 9.5v5" />
  </IconSvg>
);

export const TargetIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Circle cx={12} cy={12} r={5} fill={color} fillOpacity={0.15} stroke="none" />
    <Circle cx={12} cy={12} r={9} />
    <Circle cx={12} cy={12} r={5} />
    <Path d="M12 12l8-8M16.5 4H20v3.5" />
  </IconSvg>
);

export const PiggyBankIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M8.5 7.5h5a6.5 6.5 0 0 1 6.5 6.5c0 2.1-1 3.6-2.5 4.6v1.9h-3v-1.4H10v1.4H7v-2.4C5.4 17 4 15 4 12.6 4 9.8 6 7.5 8.5 7.5Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M8.5 7.5h5a6.5 6.5 0 0 1 6.5 6.5c0 2.1-1 3.6-2.5 4.6v1.9h-3v-1.4H10v1.4H7v-2.4C5.4 17 4 15 4 12.6 4 9.8 6 7.5 8.5 7.5Z" />
    <Path d="M20 12.4h.7a.8.8 0 0 1 .8.8v1.4a.8.8 0 0 1-.8.8H20" />
    <Path d="M15.2 7.5l.5-2.8 2.2 4.4" />
    <Path d="M17 12h.01" />
    <Circle cx={11} cy={4} r={1.75} />
  </IconSvg>
);

export const BriefcaseIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M3 9.5A2.5 2.5 0 0 1 5.5 7h13A2.5 2.5 0 0 1 21 9.5V13H3Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Rect x={3} y={7} width={18} height={13} rx={2.5} />
    <Path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7" />
    <Path d="M3 13h5.5M15.5 13H21" />
    <Rect x={9.5} y={11.5} width={5} height={3} rx={1} />
  </IconSvg>
);

export const LaptopIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Rect
      x={5}
      y={4.5}
      width={14}
      height={12}
      rx={2}
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Rect x={5} y={4.5} width={14} height={12} rx={2} />
    <Path d="M3 16.5h18l-.7 2.1a1.5 1.5 0 0 1-1.4 1H5.1a1.5 1.5 0 0 1-1.4-1Z" />
    <Path d="M10.5 18.2h3" />
  </IconSvg>
);

// --- Lote 3 ---

export const TrendingUpIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M3.5 17l5.5-5.5 3.5 3.5 8-8.5V20h-17Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M3.5 17l5.5-5.5 3.5 3.5 8-8.5" />
    <Path d="M15.5 6.5h5v5" />
  </IconSvg>
);

export const GiftIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M5 12h14v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Rect x={3} y={8} width={18} height={4} rx={1.5} />
    <Path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    <Path d="M12 8v13" />
    <Path d="M12 8c-2.5 0-4.5-1-4.5-2.8C7.5 4 8.4 3 9.6 3 11 3 12 4.7 12 8Z" />
    <Path d="M12 8c2.5 0 4.5-1 4.5-2.8C16.5 4 15.6 3 14.4 3 13 3 12 4.7 12 8Z" />
  </IconSvg>
);

export const CoinsIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Circle cx={9.5} cy={14.5} r={6} fill={color} fillOpacity={0.15} stroke="none" />
    <Circle cx={9.5} cy={14.5} r={6} />
    <Circle cx={9.5} cy={14.5} r={2.5} />
    <Path d="M8.57 8.57A6 6 0 1 1 15.43 15.43" />
  </IconSvg>
);

export const BanknoteIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Rect
      x={3}
      y={6}
      width={18}
      height={12}
      rx={2.5}
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Circle cx={12} cy={12} r={2.75} fill={color} fillOpacity={0.15} stroke="none" />
    <Rect x={3} y={6} width={18} height={12} rx={2.5} />
    <Circle cx={12} cy={12} r={2.75} />
    <Path d="M7 12h.01M17 12h.01" />
  </IconSvg>
);

export const ShoppingBagIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M5.2 8h13.6l1.1 11.3a1.5 1.5 0 0 1-1.5 1.7H5.6a1.5 1.5 0 0 1-1.5-1.7Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M5.2 8h13.6l1.1 11.3a1.5 1.5 0 0 1-1.5 1.7H5.6a1.5 1.5 0 0 1-1.5-1.7Z" />
    <Path d="M9 11V7a3 3 0 0 1 6 0v4" />
  </IconSvg>
);

export const ShirtIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M8.5 3.5a3.5 3.5 0 0 0 7 0L16.5 9.5V20.5h-9V9.5Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M8.5 3.5L3 6l1.5 4.5 3-1V20.5h9V9.5l3 1L21 6l-5.5-2.5a3.5 3.5 0 0 1-7 0Z" />
  </IconSvg>
);

export const GraduationCapIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path d="M12 4L2.5 9 12 14l9.5-5Z" fill={color} fillOpacity={0.15} stroke="none" />
    <Path d="M12 4L2.5 9 12 14l9.5-5Z" />
    <Path d="M6.5 11.2V16c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3v-4.8" />
    <Path d="M21.5 9v5.5" />
  </IconSvg>
);

export const BookOpenIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M12 7c-1.5-1.8-4-2.5-8.5-2.5V18c4.5 0 7 .7 8.5 2.5Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path
      d="M12 7c1.5-1.8 4-2.5 8.5-2.5V18c-4.5 0-7 .7-8.5 2.5Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M12 7c-1.5-1.8-4-2.5-8.5-2.5V18c4.5 0 7 .7 8.5 2.5" />
    <Path d="M12 7c1.5-1.8 4-2.5 8.5-2.5V18c-4.5 0-7 .7-8.5 2.5" />
    <Path d="M12 7v13.5" />
  </IconSvg>
);

// --- Lote 4 ---

export const PlaneIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M12 2.5c1.2 0 2 1 2 2.5v12.5l2 1.5v2l-4-1-4 1v-2l2-1.5V5c0-1.5.8-2.5 2-2.5Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M12 2.5c1.2 0 2 1 2 2.5v4.2l7 4.3v2l-7-2v4l2 1.5v2l-4-1-4 1v-2l2-1.5v-4l-7 2v-2l7-4.3V5c0-1.5.8-2.5 2-2.5Z" />
  </IconSvg>
);

export const PawPrintIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M12 11.5c-3 0-6 3.2-6 6 0 1.8 1.4 2.8 3 2.8 1.2 0 2-.6 3-.6s1.8.6 3 .6c1.6 0 3-1 3-2.8 0-2.8-3-6-6-6Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M12 11.5c-3 0-6 3.2-6 6 0 1.8 1.4 2.8 3 2.8 1.2 0 2-.6 3-.6s1.8.6 3 .6c1.6 0 3-1 3-2.8 0-2.8-3-6-6-6Z" />
    <Circle cx={6} cy={10.5} r={1.75} />
    <Circle cx={9.5} cy={6.5} r={1.75} />
    <Circle cx={14.5} cy={6.5} r={1.75} />
    <Circle cx={18} cy={10.5} r={1.75} />
  </IconSvg>
);

export const SmartphoneIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Rect
      x={6.5}
      y={2.5}
      width={11}
      height={19}
      rx={3}
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Rect x={6.5} y={2.5} width={11} height={19} rx={3} />
    <Path d="M10.5 5.5h3M10.5 18.5h3" />
  </IconSvg>
);

export const CreditCardIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M2.5 8a3 3 0 0 1 3-3h13a3 3 0 0 1 3 3v2h-19Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Rect x={2.5} y={5} width={19} height={14} rx={3} />
    <Path d="M2.5 10h19" />
    <Path d="M6.5 15h4M14 15h3.5" />
  </IconSvg>
);

export const WrenchIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M10.5 2.52V7h3V2.52A5.2 5.2 0 0 1 14 12.3V19.5a2 2 0 0 1-4 0V12.3A5.2 5.2 0 0 1 10.5 2.52Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M10.5 2.52V7h3V2.52A5.2 5.2 0 0 1 14 12.3V19.5a2 2 0 0 1-4 0V12.3A5.2 5.2 0 0 1 10.5 2.52Z" />
    <Path d="M12 18h.01" />
  </IconSvg>
);

export const ReceiptIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M7 3h10a1.5 1.5 0 0 1 1.5 1.5V21l-2.17-1.5-2.16 1.5L12 19.5 9.83 21l-2.16-1.5L5.5 21V4.5A1.5 1.5 0 0 1 7 3Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M7 3h10a1.5 1.5 0 0 1 1.5 1.5V21l-2.17-1.5-2.16 1.5L12 19.5 9.83 21l-2.16-1.5L5.5 21V4.5A1.5 1.5 0 0 1 7 3Z" />
    <Path d="M9 8.5h6M9 12.5h6M9 16.5h2.5" />
  </IconSvg>
);

export const MoreHorizontalIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Rect
      x={3}
      y={7.5}
      width={18}
      height={9}
      rx={4.5}
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Rect x={3} y={7.5} width={18} height={9} rx={4.5} />
    <Circle cx={7.5} cy={12} r={1} />
    <Circle cx={12} cy={12} r={1} />
    <Circle cx={16.5} cy={12} r={1} />
  </IconSvg>
);

export const TagIcon: MobileCategoryIconComponent = ({ color = "#000000", ...rest }) => (
  <IconSvg color={color} {...rest}>
    <Path
      d="M3 4.5A1.5 1.5 0 0 1 4.5 3h6.4a2 2 0 0 1 1.4.6l8.1 8.1a2 2 0 0 1 0 2.8l-5.9 5.9a2 2 0 0 1-2.8 0l-8.1-8.1a2 2 0 0 1-.6-1.4Z"
      fill={color}
      fillOpacity={0.15}
      stroke="none"
    />
    <Path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h6.4a2 2 0 0 1 1.4.6l8.1 8.1a2 2 0 0 1 0 2.8l-5.9 5.9a2 2 0 0 1-2.8 0l-8.1-8.1a2 2 0 0 1-.6-1.4Z" />
    <Circle cx={7.5} cy={7.5} r={1.25} />
  </IconSvg>
);

export const CUSTOM_CATEGORY_ICONS: Record<string, MobileCategoryIconComponent> = {
  utensils: UtensilsIcon,
  "shopping-cart": ShoppingCartIcon,
  coffee: CoffeeIcon,
  car: CarIcon,
  bus: BusIcon,
  fuel: FuelIcon,
  zap: ZapIcon,
  wifi: WifiIcon,
  home: HomeIcon,
  film: FilmIcon,
  "gamepad-2": Gamepad2Icon,
  music: MusicIcon,
  "heart-pulse": HeartPulseIcon,
  dumbbell: DumbbellIcon,
  target: TargetIcon,
  "piggy-bank": PiggyBankIcon,
  briefcase: BriefcaseIcon,
  laptop: LaptopIcon,
  "trending-up": TrendingUpIcon,
  gift: GiftIcon,
  coins: CoinsIcon,
  banknote: BanknoteIcon,
  "shopping-bag": ShoppingBagIcon,
  shirt: ShirtIcon,
  "graduation-cap": GraduationCapIcon,
  "book-open": BookOpenIcon,
  plane: PlaneIcon,
  "paw-print": PawPrintIcon,
  smartphone: SmartphoneIcon,
  "credit-card": CreditCardIcon,
  wrench: WrenchIcon,
  receipt: ReceiptIcon,
  "more-horizontal": MoreHorizontalIcon,
  tag: TagIcon,
};
