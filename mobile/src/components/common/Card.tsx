import React, { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle, TouchableOpacity } from 'react-native';
import { Colors, Radius, Spacing, Shadows } from '../../constants/theme';

interface CardProps {
  children: ReactNode;
  style?: ViewStyle;
  borderRadius?: number;
  backgroundColor?: string;
  borderColor?: string;
  onPress?: () => void;
  variant?: 'elevated' | 'flat' | 'outline' | 'darkEmerald' | 'gold';
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  borderRadius = Radius.cardMedium,
  backgroundColor = Colors.surface,
  borderColor = Colors.border,
  onPress,
  variant = 'flat',
}) => {
  const getVariantStyles = (): ViewStyle => {
    switch (variant) {
      case 'darkEmerald':
        return {
          backgroundColor: Colors.primary,
          borderColor: Colors.primary,
          borderWidth: 1,
          ...Shadows.hero,
        };
      case 'gold':
        return {
          backgroundColor: Colors.goldContainer,
          borderColor: Colors.tertiaryGold,
          borderWidth: 1,
        };
      case 'outline':
        return {
          backgroundColor: Colors.surface,
          borderColor: Colors.border,
          borderWidth: 1,
        };
      case 'elevated':
        return {
          backgroundColor: Colors.surface,
          borderColor: Colors.border,
          borderWidth: 1,
          ...Shadows.card,
        };
      case 'flat':
      default:
        return {
          backgroundColor,
          borderColor,
          borderWidth: 1,
        };
    }
  };

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.85}
        style={[styles.card, { borderRadius }, getVariantStyles(), style]}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.card, { borderRadius }, getVariantStyles(), style]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: Spacing.lg,
    overflow: 'hidden',
  },
});
