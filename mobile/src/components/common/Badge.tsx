import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Colors, Radius, Typography } from '../../constants/theme';

interface BadgeProps {
  label: string;
  variant?: 'success' | 'warning' | 'error' | 'info' | 'primary' | 'gold' | 'muted';
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  size = 'md',
  style,
}) => {
  const getBadgeColors = () => {
    switch (variant) {
      case 'success':
        return { bg: Colors.successContainer, text: Colors.success };
      case 'warning':
        return { bg: Colors.warningContainer, text: Colors.warning };
      case 'error':
        return { bg: Colors.errorContainer, text: Colors.error };
      case 'info':
        return { bg: Colors.infoContainer, text: Colors.info };
      case 'gold':
        return { bg: Colors.goldContainer, text: Colors.goldDark };
      case 'muted':
        return { bg: Colors.surfaceMuted, text: Colors.textSecondary };
      case 'primary':
      default:
        return { bg: Colors.primaryContainer, text: Colors.primary };
    }
  };

  const colors = getBadgeColors();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.bg,
          paddingVertical: size === 'sm' ? 2 : 4,
          paddingHorizontal: size === 'sm' ? 6 : 10,
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            color: colors.text,
            fontSize: size === 'sm' ? Typography.sizes.xs : Typography.sizes.sm,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '700',
  },
});
