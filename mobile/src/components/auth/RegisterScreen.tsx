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

export const RegisterScreen: React.FC = () => {
  const { t, navigateTo, showToast, setAuthSession } = useApp();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [otp, setOtp] = useState('');

  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isLoadingOtp, setIsLoadingOtp] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  const handleSendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      showToast('Vui lòng nhập Email hợp lệ', 'error');
      return;
    }
    if (!fullName.trim() || !phone.trim()) {
      showToast('Vui lòng nhập họ tên và số điện thoại', 'error');
      return;
    }

    setIsLoadingOtp(true);
    try {
      const res = await Api.sendOtp(cleanEmail, phone.trim(), 'REGISTER');
      setIsOtpSent(true);
      if (res.devOtp) {
        setDevOtpHint(res.devOtp);
        setOtp(res.devOtp);
      }
      showToast(res.message || 'Mã OTP đăng ký đã được gửi đến email!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Lỗi gửi mã OTP', 'error');
    } finally {
      setIsLoadingOtp(false);
    }
  };

  const handleRegister = async () => {
    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      showToast('Vui lòng điền đầy đủ thông tin', 'error');
      return;
    }
    if (pin.length !== 6) {
      showToast('Mã PIN phải đủ 6 chữ số', 'error');
      return;
    }
    if (!otp.trim()) {
      showToast('Vui lòng nhập mã OTP 6 số', 'error');
      return;
    }

    setIsRegistering(true);
    try {
      const res = await Api.register({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        pin: pin.trim(),
      });
      setAuthSession({
        token: res.token,
        user: res.user,
        wallet: res.wallet,
        activeRole: res.activeRole,
      });
      showToast('Đăng ký tài khoản thành công!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Đăng ký không thành công', 'error');
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <SafeContainer>
      <Header
        title="Đăng ký tài khoản"
        showBack
        onBack={() => navigateTo('AUTH_LOGIN')}
      />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandBox}>
          <View style={styles.badgePromo}>
            <Ionicons name="sparkles" size={14} color={Colors.onTertiary} />
            <Text style={styles.badgePromoText}>Ưu đãi Hội viên VIP giảm 10% trọn đời</Text>
          </View>
          <Text style={styles.title}>{t.registerTitle}</Text>
          <Text style={styles.subtitle}>{t.registerSubtitle}</Text>
        </View>

        <View style={styles.formCard}>
          <Input
            label={t.fullNameLabel}
            placeholder={t.fullNamePlaceholder}
            value={fullName}
            onChangeText={setFullName}
            leftIcon={<Ionicons name="person-outline" size={20} color={Colors.textSecondary} />}
          />

          <Input
            label={t.phoneLabel}
            placeholder={t.phonePlaceholder}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            leftIcon={<Ionicons name="call-outline" size={20} color={Colors.textSecondary} />}
          />

          <Input
            label={t.emailLabel}
            placeholder="Nhập email cá nhân của bạn"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon={<Ionicons name="mail-outline" size={20} color={Colors.textSecondary} />}
          />

          <Input
            label={t.pinLabel}
            placeholder={t.pinPlaceholder}
            value={pin}
            onChangeText={setPin}
            keyboardType="number-pad"
            maxLength={6}
            secureTextEntry
            helper={t.pinHint}
            leftIcon={<Ionicons name="lock-closed-outline" size={20} color={Colors.textSecondary} />}
          />

          <View style={styles.otpSection}>
            <Button
              title={isOtpSent ? 'Gửi lại mã OTP qua Email' : t.sendOtpBtn}
              onPress={handleSendOtp}
              loading={isLoadingOtp}
              variant={isOtpSent ? 'outline' : 'secondary'}
              size="md"
            />

            {isOtpSent && (
              <Input
                label={t.otpLabel}
                placeholder={t.otpPlaceholder}
                value={otp}
                onChangeText={setOtp}
                keyboardType="number-pad"
                maxLength={6}
                leftIcon={<Ionicons name="key-outline" size={20} color={Colors.textSecondary} />}
                helper={devOtpHint ? `Mã xác thực kiểm thử: ${devOtpHint}` : 'Nhập mã 6 chữ số đã gửi đến email'}
                containerStyle={{ marginTop: 12, marginBottom: 4 }}
              />
            )}
          </View>

          {isOtpSent && (
            <Button
              title={t.registerBtn}
              onPress={handleRegister}
              loading={isRegistering}
              variant="primary"
              size="lg"
              style={styles.registerBtn}
            />
          )}

          <TouchableOpacity
            onPress={() => navigateTo('AUTH_LOGIN')}
            style={styles.switchAuthBtn}
          >
            <Text style={styles.switchAuthText}>{t.hasAccount}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxxl,
    gap: 16,
  },
  brandBox: {
    alignItems: 'center',
    gap: 6,
  },
  badgePromo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.goldContainer,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  badgePromoText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.onTertiary,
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
  otpSection: {
    marginTop: 4,
    marginBottom: 8,
  },
  registerBtn: {
    marginTop: 8,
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
});
