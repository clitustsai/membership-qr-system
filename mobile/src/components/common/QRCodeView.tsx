import React from 'react';
import { StyleSheet, View, Image } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Colors, Radius } from '../../constants/theme';

interface QRCodeViewProps {
  value: string;
  size?: number;
  imageUrl?: string;
  color?: string;
  backgroundColor?: string;
}

export const QRCodeView: React.FC<QRCodeViewProps> = ({
  value,
  size = 200,
  imageUrl,
  color = Colors.primary,
  backgroundColor = Colors.surface,
}) => {
  // If value is already an image URL (such as SePay VietQR link)
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return (
      <View style={[styles.container, { width: size + 24, height: size + 24, backgroundColor }]}>
        <Image
          source={{ uri: value }}
          style={{ width: size, height: size, borderRadius: Radius.sm }}
          resizeMode="contain"
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { width: size + 24, height: size + 24, backgroundColor }]}>
      <QRCode
        value={value || 'EMPTY'}
        size={size}
        color={color}
        backgroundColor={backgroundColor}
        logo={imageUrl ? { uri: imageUrl } : undefined}
        logoSize={size * 0.2}
        logoBackgroundColor="transparent"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 12,
    borderRadius: Radius.cardMedium,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
});
