import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Shadows } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { SafeContainer } from '../common/SafeContainer';
import { Header } from '../common/Header';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Api } from '../../services/api';

export const LoginScreen: React.FC = () => {
  const { t, navigateTo, showToast, setAuthSession } = useApp();
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isLoadingOtp, setIsLoadingOtp] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  const handleSendOtp = async () => {
    const cleanInput = identifier.trim().toLowerCase();
    if (!cleanInput || !cleanInput.includes('@')) {
      showToast('Vui lòng nhập địa chỉ Email hợp lệ để nhận OTP', 'error');
      return;
    }

    setIsLoadingOtp(true);
    showToast('Đang kết nối máy chủ, vui lòng chờ...', 'info');
    try {
      const res = await Api.sendOtp(cleanInput, undefined, 'LOGIN');
      setIsOtpSent(true);
      if (res.devOtp) {
        setDevOtpHint(res.devOtp);
        setOtp(res.devOtp);
      }
      showToast(res.message || 'Mã OTP đã được gửi đến Email của bạn!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Không thể kết nối máy chủ. Vui lòng thử lại sau 30 giây.', 'error');
    } finally {
      setIsLoadingOtp(false);
    }
  };

  const handleVerifyLogin = async () => {
    const cleanInput = identifier.trim().toLowerCase();
    if (!cleanInput || !cleanInput.includes('@')) {
      showToast('Vui lòng nhập địa chỉ Email hợp lệ', 'error');
      return;
    }
    if (!otp.trim()) {
      showToast('Vui lòng nhập mã OTP 6 số', 'error');
      return;
    }

    setIsVerifying(true);
    try {
      const res = await Api.verifyOtp(cleanInput, otp.trim());
      setAuthSession({
        token: res.token,
        user: res.user,
        wallet: res.wallet,
        activeRole: res.activeRole,
      });
      showToast('Đăng nhập thành công!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Mã OTP không chính xác hoặc đã hết hạn', 'error');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <SafeContainer>
      <Header authMode title="Đăng nhập" showRoleSwitcher={false} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandBox}>
          <View style={styles.brandIconWrapper}>
            <Ionicons name="shield-checkmark" size={30} color={Colors.onPrimary} />
          </View>
          <Text style={styles.title}>{t.loginTitle}</Text>
          <Text style={styles.subtitle}>Xác thực an toàn qua Email OTP</Text>
        </View>

        <View style={styles.formCard}>
          <Input
            label="Địa chỉ Email"
            placeholder="Nhập email (VD: phamtheants@gmail.com)"
            value={identifier}
            onChangeText={(txt) => {
              setIdentifier(txt);
              if (isOtpSent) {
                setIsOtpSent(false);
                setOtp('');
                setDevOtpHint(null);
              }
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon={<Ionicons name="mail-outline" size={20} color={Colors.textSecondary} />}
          />

          {!isOtpSent ? (
            <Button
              title={t.sendOtpBtn}
              onPress={handleSendOtp}
              loading={isLoadingOtp}
              variant="primary"
              size="lg"
              style={styles.actionBtn}
            />
          ) : (
            <>
              <Input
                label={t.otpLabel}
                placeholder={t.otpPlaceholder}
                value={otp}
                onChangeText={setOtp}
                keyboardType="number-pad"
                maxLength={6}
                leftIcon={<Ionicons name="key-outline" size={20} color={Colors.textSecondary} />}
                helper={devOtpHint ? `Mã OTP môi trường kiểm thử: ${devOtpHint}` : 'Nhập mã 6 số đã gửi vào hộp thư Gmail'}
              />

              <Button
                title={t.loginBtn}
                onPress={handleVerifyLogin}
                loading={isVerifying}
                variant="primary"
                size="lg"
                style={styles.actionBtn}
              />

              <TouchableOpacity
                onPress={handleSendOtp}
                disabled={isLoadingOtp}
                style={styles.resendBtn}
              >
                <Text style={styles.resendText}>{t.resendOtpBtn}</Text>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity
            onPress={() => navigateTo('AUTH_REGISTER')}
            style={styles.switchAuthBtn}
          >
            <Text style={styles.switchAuthText}>{t.noAccount}</Text>
          </TouchableOpacity>
        </View>

        {/* Role routing policy info */}
        <View style={styles.policyBox}>
          <View style={styles.policyHeader}>
            <Ionicons name="information-circle-outline" size={18} color={Colors.primary} />
            <Text style={styles.policyTitle}>Phân luồng tài khoản theo Email</Text>
          </View>
          <Text style={styles.policyLine}>• phamtheants@gmail.com → Chủ cơ sở (Owner)</Text>
          <Text style={styles.policyLine}>• anmsat8@gmail.com → Nhân viên thu ngân</Text>
          <Text style={styles.policyLine}>• Các email khác → Khách hàng / Hội viên</Text>
        </View>
      </ScrollView>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    gap: 20,
  },
  brandBox: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  brandIconWrapper: {
    width: 60,
    height: 60,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    ...Shadows.hero,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: 20,
    ...Shadows.card,
  },
  actionBtn: {
    marginTop: 6,
  },
  resendBtn: {
    alignItems: 'center',
    marginTop: 14,
  },
  resendText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
  },
  switchAuthBtn: {
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  switchAuthText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  policyBox: {
    backgroundColor: Colors.secondaryContainer,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 16,
    gap: 4,
  },
  policyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  policyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  policyLine: {
    fontSize: 12,
    color: Colors.textPrimary,
    lineHeight: 18,
  },
});
