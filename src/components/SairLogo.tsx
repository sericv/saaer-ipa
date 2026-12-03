import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

interface SairLogoProps {
  size?: number;
}

export function SairLogo({ size = 44 }: SairLogoProps) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <Circle
        cx="20"
        cy="20"
        r="18"
        fill={colors.canvasElevated}
        stroke={colors.accent}
        strokeWidth="2"
      />
      <Path
        d="M25.5 13.5C24.5 10.5 16 10.5 14.5 14C13 17.5 27 22.5 25.5 26C24 29.5 15.5 29.5 14.5 26.5"
        stroke={colors.accent}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <Circle cx="25.5" cy="13.5" r="2.5" fill={colors.accent} />
      <Circle cx="14.5" cy="26.5" r="2" fill={colors.accent} fillOpacity={0.7} />
    </Svg>
  );
}
