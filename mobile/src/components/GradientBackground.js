import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Rect } from 'react-native-svg';
import { colors } from '../theme';

// Static, near-zero-cost backdrop: oat cream with two soft glows
// (butter top-right, sage bottom-left) drawn as radial gradients.
export default function GradientBackground() {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.inset }]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="butter" cx="85%" cy="8%" rx="70%" ry="45%" fx="85%" fy="8%">
            <Stop offset="0" stopColor="#F6E3B4" stopOpacity="0.75" />
            <Stop offset="1" stopColor="#F6E3B4" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="sage" cx="10%" cy="95%" rx="75%" ry="45%" fx="10%" fy="95%">
            <Stop offset="0" stopColor="#D5E0C3" stopOpacity="0.7" />
            <Stop offset="1" stopColor="#D5E0C3" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#butter)" />
        <Rect width="100%" height="100%" fill="url(#sage)" />
      </Svg>
    </View>
  );
}
