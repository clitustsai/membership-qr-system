import React, { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle, Platform, StatusBar as RNStatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '../../constants/theme';

interface SafeContainerProps {
  children: ReactNode;
  style?: ViewStyle;
  backgroundColor?: string;
  statusBarStyle?: 'light' | 'dark' | 'auto';
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}

export const SafeContainer: React.FC<SafeContainerProps> = ({
  children,
  style,
  backgroundColor = Colors.background,
  statusBarStyle = 'dark',
  edges = ['top', 'bottom', 'left', 'right'],
}) => {
  const insets = useSafeAreaInsets();

  // Respect native device safe areas (status bar, punch-hole/notch height, gesture bar)
  // without artificially squeezing left/right horizontal edges in portrait mode.
  const androidStatusFallback = Platform.OS === 'android' ? RNStatusBar.currentHeight || 28 : 44;
  const topInset = insets.top > 0 ? insets.top : androidStatusFallback;
  const bottomInset = insets.bottom;
  const leftInset = insets.left;
  const rightInset = insets.right;

  const paddingStyle: ViewStyle = {
    paddingTop: edges.includes('top') ? topInset : 0,
    paddingBottom: edges.includes('bottom') ? bottomInset : 0,
    paddingLeft: edges.includes('left') ? leftInset : 0,
    paddingRight: edges.includes('right') ? rightInset : 0,
  };

  return (
    <View style={[styles.container, { backgroundColor }, paddingStyle, style]}>
      <StatusBar style={statusBarStyle} />
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
});
