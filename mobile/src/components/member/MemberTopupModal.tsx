import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Shadows } from '../../constants/theme';
import { Config } from '../../constants/config';
import { useApp } from '../../context/AppContext';
import { SafeContainer } from '../common/SafeContainer';
import { Header } from '../common/Header';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { QRCodeView } from '../common/QRCodeView';
import { Api } from '../../services/api';
import { TopupPackage } from '../../types';

export const MemberTopupModal: React.FC = () => {
  const { t, goBack, updateBalance, showToast, refreshUserData } = useApp();

  const [packages, setPackages] = useState<TopupPackage[]>([]);
  const [selectedPkgId, setSelectedPkgId] = useState<string>('pkg-2');
  const [customAmountStr, setCustomAmountStr] = useState<string>('');
  const [isLoadingOrder, setIsLoadingOrder] = useState<boolean>(false);

  const [isQrModalVisible, setIsQrModalVisible] = useState<boolean>(false);
  const [orderDetails, setOrderDetails] = useState<{
    orderCode: string;
    amount: number;
    vietQrUrl: string;
    transferContent: string;
  } | null>(null);
  const [isListening, setIsListening] = useState<boolean>(false);

  // SSE listener: auto-detect when SePay webhook completes the topup
  useEffect(() => {
    if (!isListening || !orderDetails?.orderCode) return;

    let sseSource: any = null;
    let closed = false;

    const setupSSE = async () => {
      try {
        const { Config } = await import('../../constants/config');
        const baseUrl = (Config.API_URL as string).replace('/api', '');
        const sseUrl = `${baseUrl}/api/topup/sse/${orderDetails.orderCode}`;

        // React Native doesn't have built-in EventSource — use fetch-based polling as fallback
        // Try native EventSource (Expo/RN polyfill) if available
        const GlobalES = (global as any).EventSource;
        if (!GlobalES) return; // fallback: polling handled by getOrderStatus below

        sseSource = new GlobalES(sseUrl);

        sseSource.addEventListener('TOPUP_SUCCESS', async (event: any) => {
          if (closed) return;
          try {
            const data = JSON.parse(event.data || '{}');
            closed = true;
            sseSource?.close();
            setIsListening(false);
            setIsQrModalVisible(false);
            await refreshUserData();
            showToast(`${t.topupSuccessNotice} +${Number(data.amount || 0).toLocaleString('vi-VN')} đ`, 'success');
            goBack();
          } catch { /* ignore */ }
        });

        sseSource.addEventListener('error', () => {
          sseSource?.close();
        });
      } catch { /* SSE not supported, polling handles it */ }
    };

    setupSSE();

    // Polling fallback every 5s when SSE not available
    const pollInterval = setInterval(async () => {
      if (closed) { clearInterval(pollInterval); return; }
      try {
        const status = await Api.getOrderStatus(orderDetails.orderCode);
        if (status?.status === 'COMPLETED') {
          closed = true;
          clearInterval(pollInterval);
          sseSource?.close();
          setIsListening(false);
          setIsQrModalVisible(false);
          await refreshUserData();
          showToast(`${t.topupSuccessNotice} +${formatVND(orderDetails.amount)}`, 'success');
          goBack();
        }
      } catch { /* ignore poll errors */ }
    }, 5000);

    return () => {
      closed = true;
      clearInterval(pollInterval);
      sseSource?.close();
    };
  }, [isListening, orderDetails?.orderCode]);

  useEffect(() => {
    (async () => {
      const pkgs = await Api.getPackages();
      const safePkgs = Array.isArray(pkgs) ? pkgs : [];
      setPackages(safePkgs);
      if (safePkgs.length > 0 && !safePkgs.some((p) => p.id === selectedPkgId)) {
        setSelectedPkgId(safePkgs[Math.min(1, safePkgs.length - 1)].id);
      }
    })();
  }, []);

  const formatVND = (num: number) => `${Number(num || 0).toLocaleString('vi-VN')} đ`;

  const getSelectedAmount = (): number => {
    if (customAmountStr.trim()) {
      const parsed = parseInt(customAmountStr.replace(/\D/g, ''), 10);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    const pkg = packages.find((p) => p.id === selectedPkgId);
    return pkg ? pkg.amount : 1000000;
  };

  const handleCreateOrder = async () => {
    const amount = getSelectedAmount();
    if (amount < 50000) {
      showToast(t.topupMinNotice, 'error');
      return;
    }

    setIsLoadingOrder(true);
    try {
      const order = await Api.createTopupOrder(amount, customAmountStr ? undefined : selectedPkgId);
      setOrderDetails(order);
      setIsQrModalVisible(true);
      setIsListening(true);
    } catch (err: any) {
      showToast(err.message || t.topupErrorCreate, 'error');
    } finally {
      setIsLoadingOrder(false);
    }
  };

  const handleCopy = (text: string, label: string) => {
    showToast(`Đã sao chép ${label}: ${text}`, 'success');
  };

  const handleSimulateSuccess = async () => {
    if (!orderDetails) return;

    // Call backend to actually process the topup in DB
    await Api.simulateTopup(orderDetails.orderCode);

    // Sync real balance from server instead of guessing locally
    await refreshUserData();

    setIsQrModalVisible(false);
    setIsListening(false);
    showToast(
      `${t.topupSuccessNotice} +${formatVND(orderDetails.amount)}`,
      'success'
    );
    goBack();
  };

  return (
    <SafeContainer>
      <Header title={t.topupTitle} showBack onBack={goBack} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >

        {/* Package Selection List (Stitch B02 Single-Column Cards with Radio/Check) */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionTitle}>{t.selectPackage}</Text>
          <View style={styles.packageList}>
            {packages.map((pkg, idx) => {
              const isSelected = selectedPkgId === pkg.id && !customAmountStr;
              const totalCredit = pkg.amount + pkg.bonusAmount;
              const isPopular = idx === 1;
              return (
                <TouchableOpacity
                  key={pkg.id}
                  onPress={() => {
                    setSelectedPkgId(pkg.id);
                    setCustomAmountStr('');
                  }}
                  activeOpacity={0.85}
                  style={[styles.pkgCard, isSelected && styles.pkgCardSelected]}
                >
                  <View style={styles.pkgLeftCol}>
                    <View style={styles.pkgNameRow}>
                      <Text style={[styles.pkgName, isSelected && styles.pkgNameSelected]}>
                        {pkg.name}
                      </Text>
                      {isPopular && (
                        <View style={styles.popularPill}>
                          <Text style={styles.popularPillText}>{t.popularLabel}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.pkgAmount, isSelected && styles.pkgAmountSelected]}>
                      {formatVND(pkg.amount)}
                    </Text>
                    <Text style={styles.pkgSubText}>
                      {pkg.bonusAmount > 0
                        ? `${t.bonusText}: +${formatVND(pkg.bonusAmount)} · ${t.topupTotalLabel} ${formatVND(totalCredit)}`
                        : `${t.topupTotalLabel} ${formatVND(pkg.amount)}`}
                    </Text>
                  </View>

                  <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                    {isSelected ? <Ionicons name="checkmark" size={14} color={Colors.onPrimary} /> : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Custom Amount */}
        <View style={styles.customCard}>
          <Text style={styles.customLabel}>{t.customAmount}</Text>
          <Input
            placeholder={t.customAmountPlaceholder}
            value={customAmountStr}
            onChangeText={(txt) => {
              setCustomAmountStr(txt);
              if (txt) setSelectedPkgId('');
            }}
            keyboardType="number-pad"
            leftIcon={<Ionicons name="cash-outline" size={20} color={Colors.textSecondary} />}
            containerStyle={{ marginBottom: 0 }}
          />
        </View>

        {/* Transparency Note (Stitch B02) */}
        <View style={styles.securityNote}>
          <Ionicons name="shield-checkmark-outline" size={20} color={Colors.primary} />
          <Text style={styles.securityNoteText}>{t.topupSecurityNote}</Text>
        </View>
      </ScrollView>

      {/* Sticky Bottom CTA Footer (Stitch B02) */}
      <View style={styles.stickyFooter}>
        <Button title={`${t.topupContinueBtn} · ${formatVND(getSelectedAmount())}`} onPress={handleCreateOrder} loading={isLoadingOrder} variant="primary" size="lg" />
      </View>

      {/* VietQR SePay Modal */}
      <Modal visible={isQrModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{t.vietqrModalTitle}</Text>
                <Text style={styles.modalSubtitle}>{t.vietqrSubtitle}</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setIsQrModalVisible(false);
                  setIsListening(false);
                }}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {orderDetails && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.qrContainer}>
                  <QRCodeView value={orderDetails.vietQrUrl} size={210} />
                  <Text style={styles.qrAmountValue}>{formatVND(orderDetails.amount)}</Text>
                </View>

                <View style={styles.detailsCard}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.bankName}</Text>
                    <Text style={styles.detailValBold}>{Config.SEPAY_BANK.BANK_NAME}</Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.accountNumber}</Text>
                    <TouchableOpacity
                      onPress={() => handleCopy(Config.SEPAY_BANK.ACCOUNT_NUMBER, t.accountNumber)}
                      style={styles.copyRow}
                    >
                      <Text style={styles.detailValAccent}>{Config.SEPAY_BANK.ACCOUNT_NUMBER}</Text>
                      <Ionicons name="copy-outline" size={16} color={Colors.primary} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.accountHolder}</Text>
                    <Text style={styles.detailValBold}>{Config.SEPAY_BANK.ACCOUNT_HOLDER}</Text>
                  </View>

                  <View style={styles.detailRowBordered}>
                    <View>
                      <Text style={styles.detailLabel}>{t.transferCode}</Text>
                      <Text style={styles.transferMemo}>{orderDetails.transferContent}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleCopy(orderDetails.transferContent, t.transferCode)}
                      style={styles.copyBtnPill}
                    >
                      <Ionicons name="copy" size={14} color={Colors.onPrimary} />
                      <Text style={styles.copyBtnPillText}>{t.copy}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.realtimeAlert}>
                  {isListening ? <ActivityIndicator size="small" color={Colors.primary} /> : null}
                  <Text style={styles.realtimeText}>{t.waitingSePayAlert}</Text>
                </View>

                <TouchableOpacity onPress={handleSimulateSuccess} style={styles.simulateBtn}>
                  <Ionicons name="flash" size={16} color={Colors.onTertiary} />
                  <Text style={styles.simulateBtnText}>{t.simulateTopupSuccess}</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: 24,
    gap: 20,
  },
  balanceSummaryCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.card,
  },
  balanceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  balanceIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryContainer,
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceHint: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  balanceValue: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  currencyPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceMuted,
  },
  currencyText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },

  sectionBlock: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  packageList: {
    gap: 12,
  },
  pkgCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  pkgCardSelected: {
    backgroundColor: Colors.secondaryContainer,
    borderWidth: 2,
    borderColor: Colors.primary,
    ...Shadows.card,
  },
  pkgLeftCol: {
    flex: 1,
    gap: 4,
  },
  pkgNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pkgName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  pkgNameSelected: {
    color: Colors.primary,
  },
  popularPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.goldContainer,
  },
  popularPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onTertiary,
  },
  pkgAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  pkgAmountSelected: {
    color: Colors.primary,
  },
  pkgSubText: {
    fontSize: 12,
    color: Colors.secondary,
    fontVariant: ['tabular-nums'],
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Colors.borderDark,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },

  customCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: 16,
    gap: 8,
  },
  customLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },

  securityNote: {
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  securityNoteText: {
    flex: 1,
    fontSize: 12,
    color: Colors.textPrimary,
    lineHeight: 18,
  },

  stickyFooter: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.xl,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.lg,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrContainer: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
    gap: 10,
  },
  qrAmountValue: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.primary,
    fontVariant: ['tabular-nums'],
  },
  detailsCard: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: 16,
    gap: 12,
    marginBottom: Spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  detailValBold: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  copyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailValAccent: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
    fontVariant: ['tabular-nums'],
  },
  detailRowBordered: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
  },
  transferMemo: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  copyBtnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.md,
  },
  copyBtnPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onPrimary,
  },
  realtimeAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    marginBottom: 10,
  },
  realtimeText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  simulateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.goldContainer,
    borderRadius: Radius.md,
    paddingVertical: 14,
    marginBottom: 12,
  },
  simulateBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.onTertiary,
  },
});
