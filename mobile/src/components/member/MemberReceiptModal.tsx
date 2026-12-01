import React from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Shadows } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { SafeContainer } from '../common/SafeContainer';
import { Button } from '../common/Button';

export const MemberReceiptModal: React.FC = () => {
  const { wallet, t, navigateTo, navigationParams } = useApp();

  const transaction = navigationParams?.transaction;
  const merchantName = navigationParams?.merchantName || 'Nhà Hàng Hoàng Yến Cuisine';
  const branchName = navigationParams?.branchName || 'Chi nhánh Quận 1';
  const finalPayable = navigationParams?.finalPayable || 765000;
  const discountAmount = navigationParams?.discountAmount || 85000;
  const balanceAfter = navigationParams?.balanceAfter ?? wallet?.balance ?? 0;
  const txCode = transaction?.code || `TXN${Math.floor(100000 + Math.random() * 900000)}`;

  const formatVND = (num: number) => `${Number(num).toLocaleString('vi-VN')} đ`;

  return (
    <SafeContainer>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Stitch B12 Success Hero */}
        <View style={styles.heroCard}>
          <View style={styles.successCircle}>
            <Ionicons name="checkmark-circle-outline" size={38} color={Colors.primary} />
          </View>
          <View style={styles.titleBlock}>
            <Text style={styles.successTitle}>{t.paySuccessTitle}</Text>
            <Text style={styles.timestamp}>{new Date().toLocaleString('vi-VN')}</Text>
          </View>
          <Text style={styles.amountDisplay}>{formatVND(finalPayable)}</Text>
          <View style={styles.statusPill}>
            <Text style={styles.statusPillText}>Đã thanh toán</Text>
          </View>
        </View>

        {/* Stitch B12 Receipt Details */}
        <View style={styles.detailsCard}>
          <View style={styles.row}>
            <Text style={styles.label}>Cơ sở nhận</Text>
            <Text style={styles.valRight} numberOfLines={2}>
              {merchantName} · {branchName}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>{t.txCode}</Text>
            <Text style={styles.valMono}>{txCode}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>{t.txDiscountSaved}</Text>
            <Text style={[styles.valRight, { color: Colors.goldDark }]}>
              +{formatVND(discountAmount)}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Hình thức</Text>
            <Text style={styles.valRight}>Ví hội viên (QR)</Text>
          </View>

          <View style={styles.balanceRow}>
            <Text style={styles.label}>Số dư khả dụng còn lại</Text>
            <Text style={styles.balanceRemainVal}>{formatVND(balanceAfter)}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={t.backHomeBtn}
          onPress={() => navigateTo('B01_HOME')}
          variant="primary"
          size="lg"
        />
        <Button
          title="Xem chi tiết giao dịch"
          onPress={() => navigateTo('B14_HISTORY')}
          variant="secondary"
          size="md"
        />
      </View>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl,
    paddingBottom: 24,
    gap: 18,
  },
  heroCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    ...Shadows.card,
  },
  successCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.pill,
    backgroundColor: Colors.successContainer,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleBlock: {
    alignItems: 'center',
    gap: 4,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  timestamp: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  amountDisplay: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.primary,
    fontVariant: ['tabular-nums'],
    paddingTop: 4,
  },
  statusPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.successContainer,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },

  detailsCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: 20,
    gap: 14,
    ...Shadows.card,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  label: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  valRight: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  valMono: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  balanceRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceRemainVal: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
    fontVariant: ['tabular-nums'],
  },

  footer: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    gap: 10,
    backgroundColor: Colors.background,
  },
});
