import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '../../constants/theme';
import { useApp } from '../../context/AppContext';

export const Toast: React.FC = () => {
  const { toast, hideToast } = useApp();

  if (!toast.visible) return null;

  const isSuccess = toast.type === 'success' || !toast.type;
  const isError = toast.type === 'error';

  return (
    <View style={styles.toastContainer} pointerEvents="box-none">
      <TouchableOpacity
        onPress={hideToast}
        activeOpacity={0.9}
        style={[
          styles.pill,
          isSuccess && styles.pillSuccess,
          isError && styles.pillError,
        ]}
      >
        <Ionicons
          name={isSuccess ? 'checkmark-circle' : isError ? 'alert-circle' : 'information-circle'}
          size={18}
          color={isSuccess ? Colors.success : isError ? Colors.error : Colors.info}
        />
        <Text style={styles.text}>{toast.message}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    top: 60,
    left: 16,
    right: 16,
    zIndex: 99999,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
    maxWidth: '90%',
  },
  pillSuccess: {
    borderColor: Colors.success,
    backgroundColor: '#F3FAF6',
  },
  pillError: {
    borderColor: Colors.error,
    backgroundColor: '#FCF2F3',
  },
  text: {
    fontSize: Typography.sizes.sm,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
});
