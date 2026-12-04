import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { SafeContainer } from '../common/SafeContainer';
import { Header } from '../common/Header';
import { Api } from '../../services/api';

// ── Fetch menu items from API ──────────────────────────────────────────────
import { Config } from '../../constants/config';

async function fetchMenuForToken(token: string): Promise<MenuItem[]> {
  try {
    const res = await fetch(`${Config.API_URL}/menu/by-token/${encodeURIComponent(token)}`);
    const json = await res.json();
    if (json.success && Array.isArray(json.data) && json.data.length > 0) {
      return json.data.map((d: any) => ({ id: d.id, name: d.name, price: Number(d.price), unit: d.unit || '' }));
    }
  } catch { /* fall through to hardcode */ }
  return [];
}

// ── Demo menu data per venue token (fallback, multilingual) ───────────────
type MenuItemLang = { id: string; name: Record<string,string>; price: number; unit: Record<string,string> };

const VENUE_MENUS_ML: Record<string, MenuItemLang[]> = {
  'BRANCH_QR:hoang_yen_q1': [
    { id:'m1', name:{vi:'Lẩu Thái hải sản',en:'Thai Seafood Hotpot',zh:'泰式海鲜火锅'}, price:380000, unit:{vi:'/nồi',en:'/pot',zh:'/锅'} },
    { id:'m2', name:{vi:'Gỏi cuốn tôm thịt (6 cuốn)',en:'Fresh Prawn Rolls (6pcs)',zh:'虾肉春卷 (6个)'}, price:85000, unit:{vi:'/phần',en:'/portion',zh:'/份'} },
    { id:'m3', name:{vi:'Cơm chiên dương châu',en:'Yang Chow Fried Rice',zh:'扬州炒饭'}, price:75000, unit:{vi:'/phần',en:'/portion',zh:'/份'} },
    { id:'m4', name:{vi:'Nước ngọt / bia lon',en:'Soft Drink / Beer',zh:'饮料 / 罐装啤酒'}, price:25000, unit:{vi:'/lon',en:'/can',zh:'/罐'} },
    { id:'m5', name:{vi:'Chè thái trân châu',en:'Thai Bubble Tea',zh:'泰式珍珠奶茶'}, price:45000, unit:{vi:'/ly',en:'/cup',zh:'/杯'} },
  ],
  'BRANCH_QR:kingdom_ktv_hbt': [
    { id:'k1', name:{vi:'Phòng KTV VIP (1h)',en:'VIP KTV Room (1hr)',zh:'VIP KTV包厢 (1小时)'}, price:350000, unit:{vi:'/giờ',en:'/hr',zh:'/小时'} },
    { id:'k2', name:{vi:'Phòng KTV Standard (1h)',en:'Standard KTV Room (1hr)',zh:'标准KTV包厢 (1小时)'}, price:200000, unit:{vi:'/giờ',en:'/hr',zh:'/小时'} },
    { id:'k3', name:{vi:'Combo bia Tiger 6 lon',en:'Tiger Beer Pack (6 cans)',zh:'虎牌啤酒套餐 (6罐)'}, price:150000, unit:{vi:'/combo',en:'/pack',zh:'/套'} },
    { id:'k4', name:{vi:'Mồi ăn kèm (đĩa trái cây)',en:'Fruit Platter',zh:'水果拼盘'}, price:120000, unit:{vi:'/đĩa',en:'/plate',zh:'/盘'} },
    { id:'k5', name:{vi:'Nước suối / nước ngọt',en:'Water / Soft Drink',zh:'矿泉水 / 饮料'}, price:20000, unit:{vi:'/chai',en:'/bottle',zh:'/瓶'} },
  ],
  'BRANCH_QR:annam_spa_td': [
    { id:'s1', name:{vi:'Massage body toàn thân 90p',en:'Full Body Massage 90min',zh:'全身按摩 90分钟'}, price:350000, unit:{vi:'/người',en:'/person',zh:'/人'} },
    { id:'s2', name:{vi:'Massage đá nóng 60p',en:'Hot Stone Massage 60min',zh:'热石按摩 60分钟'}, price:280000, unit:{vi:'/người',en:'/person',zh:'/人'} },
    { id:'s3', name:{vi:'Chăm sóc da mặt cơ bản',en:'Basic Facial Treatment',zh:'基础护肤疗程'}, price:200000, unit:{vi:'/lần',en:'/session',zh:'/次'} },
    { id:'s4', name:{vi:'Ngâm chân thảo dược 30p',en:'Herbal Foot Soak 30min',zh:'草药足浴 30分钟'}, price:90000, unit:{vi:'/người',en:'/person',zh:'/人'} },
    { id:'s5', name:{vi:'Combo couple (2 người)',en:'Couple Package (2 persons)',zh:'情侣套餐 (2人)'}, price:650000, unit:{vi:'/combo',en:'/pack',zh:'/套'} },
  ],
};

function getLocalizedMenu(token: string, lang: string): MenuItem[] {
  const items = VENUE_MENUS_ML[token];
  if (!items) return [];
  const l = (lang === 'zh' || lang === 'en') ? lang : 'vi';
  return items.map(i => ({ id: i.id, name: i.name[l] || i.name.vi, price: i.price, unit: i.unit[l] || i.unit.vi }));
}

type MenuItem = { id: string; name: string; price: number; unit: string };
type VenueItem = { id: string; name: string; branchName: string; token: string; amount: number; category: string };

export const MemberScanQRScreen: React.FC = () => {
  const { t, language, goBack, navigateTo, showToast, navigationParams } = useApp();
  const [torchOn, setTorchOn] = useState(false);

  // Menu picker state
  const [menuVisible, setMenuVisible] = useState(false);
  const [selectedVenue, setSelectedVenue] = useState<VenueItem | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const getSampleVenuesDefault = (): VenueItem[] => [
    { id: 'b1', name: 'Nhà Hàng Hoàng Yến Cuisine', branchName: 'Hoàng Yến - Chi nhánh Quận 1', token: 'BRANCH_QR:hoang_yen_q1', amount: 850000, category: t.categoryLabelRestaurant },
    { id: 'b2', name: 'Kingdom KTV Luxury', branchName: 'Kingdom KTV - Chi nhánh Trung Tâm', token: 'BRANCH_QR:kingdom_ktv_hbt', amount: 1450000, category: t.categoryLabelKTV },
    { id: 'b3', name: 'An Nam Traditional Spa & Massage', branchName: 'An Nam Spa - Chi nhánh Thảo Điền', token: 'BRANCH_QR:annam_spa_td', amount: 600000, category: t.categoryLabelMassage },
  ];

  const [sampleVenues, setSampleVenues] = useState<VenueItem[]>(getSampleVenuesDefault);

  useEffect(() => {
    setSampleVenues(getSampleVenuesDefault());
    setApiMenuOverride({});
  }, [t]);

  // Auto-open menu when navigated from Discover/Home with presetBranch
  useEffect(() => {
    const branch = navigationParams?.presetBranch;
    if (branch && branch.id) {
      const venue: VenueItem = {
        id: branch.id,
        name: branch.merchantName || branch.name || 'Cơ sở',
        branchName: branch.name || '',
        token: branch.counterQrToken || '',
        amount: 500000,
        category: '',
      };
      openMenu(venue);
    }
  }, [navigationParams]);

  useEffect(() => {
    (async () => {
      try {
        const merchants = await Api.getMerchants();
        if (Array.isArray(merchants) && merchants.length > 0) {
          const allBranches = merchants.flatMap((m: any) =>
            (m.branches || []).map((b: any) => ({ ...b, merchantName: m.name }))
          );
          setSampleVenues((prev) =>
            prev.map((v) => {
              const matched = allBranches.find((b: any) => b.counterQrToken === v.token);
              return matched ? { ...v, id: matched.id, name: matched.merchantName || v.name, branchName: matched.name || v.branchName } : v;
            })
          );
        }
      } catch { /* Keep defaults */ }
    })();
  }, []);

  const [apiMenuOverride, setApiMenuOverride] = useState<Record<string, MenuItem[]>>({});

  const openMenu = async (venue: VenueItem) => {
    setSelectedVenue(venue);
    setQuantities({});
    setMenuVisible(true);
    // Try loading live menu from merchant portal first
    const apiItems = await fetchMenuForToken(venue.token);
    if (apiItems.length > 0) {
      setApiMenuOverride((prev) => ({ ...prev, [venue.token]: apiItems }));
    }
  };

  const changeQty = (itemId: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, (prev[itemId] || 0) + delta);
      return { ...prev, [itemId]: next };
    });
  };

  const menuItems = selectedVenue
    ? (apiMenuOverride[selectedVenue.token] || getLocalizedMenu(selectedVenue.token, language) || [])
    : [];
  const totalAmount = menuItems.reduce((sum, item) => sum + item.price * (quantities[item.id] || 0), 0);
  const selectedCount = Object.values(quantities).reduce((s, q) => s + q, 0);

  const handleConfirmOrder = () => {
    if (totalAmount === 0) {
      showToast(t.menuSelectAtLeastOne, 'error');
      return;
    }
    setMenuVisible(false);
    showToast(`${t.scanRecognized} ${selectedVenue!.name}`, 'success');
    navigateTo('B10_CONFIRM_PAY', {
      venue: selectedVenue,
      originalAmount: totalAmount,
      branchId: selectedVenue!.id,
      merchantName: selectedVenue!.name,
      branchName: selectedVenue!.branchName,
    });
  };

  const formatVND = (n: number) => `${n.toLocaleString('vi-VN')} đ`;

  return (
    <SafeContainer backgroundColor={Colors.surfaceInverse} statusBarStyle="light">
      <Header title={t.scanTitle} showBack onBack={goBack} variant="dark"
        rightAction={
          <TouchableOpacity onPress={() => { setTorchOn(!torchOn); showToast(torchOn ? t.torchOffToast : t.torchOnToast, 'info'); }}
            style={[styles.torchIconBtn, torchOn && styles.torchIconBtnActive]}>
            <Ionicons name={torchOn ? 'flash' : 'flash-outline'} size={20} color={torchOn ? Colors.onTertiary : Colors.onPrimary} />
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* QR Viewfinder */}
        <View style={styles.viewfinderSection}>
          <View style={styles.viewfinderBox}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
            <View style={styles.scanLine} />
            <Ionicons name="qr-code-outline" size={56} color="rgba(220, 239, 233, 0.25)" />
          </View>
          <Text style={styles.scanHeadline}>{t.scanHeadline}</Text>
          <Text style={styles.scanSub}>{t.scanHint}</Text>
        </View>

        {/* Sample Venues */}
        <View style={styles.sampleSection}>
          <Text style={styles.sampleTitle}>{t.sampleVenues}</Text>
          <View style={styles.sampleList}>
            {sampleVenues.map((v) => (
              <TouchableOpacity key={v.id} onPress={() => openMenu(v)} activeOpacity={0.85} style={styles.sampleCard}>
                <View style={styles.sampleLeft}>
                  <View style={styles.sampleTopRow}>
                    <Text style={styles.sampleName} numberOfLines={1}>{v.name}</Text>
                    <View style={styles.sampleCategoryPill}>
                      <Text style={styles.sampleCategoryText}>{v.category}</Text>
                    </View>
                  </View>
                  <Text style={styles.sampleBranch}>{v.branchName}</Text>
                  <Text style={styles.menuHint}>{t.menuViewServices}</Text>
                </View>
                <View style={styles.scanSimulateBadge}>
                  <Ionicons name="restaurant-outline" size={16} color={Colors.onPrimary} />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* ── Menu Picker Modal ───────────────────────────────────── */}
      <Modal visible={menuVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHandleBar} />
              <Text style={styles.modalVenueName}>{selectedVenue?.name}</Text>
              <Text style={styles.modalBranchName}>{selectedVenue?.branchName}</Text>
            </View>

            <ScrollView style={styles.menuScroll} showsVerticalScrollIndicator={false}>
              {menuItems.map((item) => {
                const qty = quantities[item.id] || 0;
                return (
                  <View key={item.id} style={styles.menuRow}>
                    <View style={styles.menuItemInfo}>
                      <Text style={styles.menuItemName}>{item.name}</Text>
                      <Text style={styles.menuItemPrice}>{formatVND(item.price)}<Text style={styles.menuItemUnit}> {item.unit}</Text></Text>
                    </View>
                    <View style={styles.qtyControl}>
                      <TouchableOpacity onPress={() => changeQty(item.id, -1)} style={[styles.qtyBtn, qty === 0 && styles.qtyBtnDisabled]} disabled={qty === 0}>
                        <Ionicons name="remove" size={16} color={qty === 0 ? Colors.textMuted : Colors.primary} />
                      </TouchableOpacity>
                      <Text style={styles.qtyText}>{qty}</Text>
                      <TouchableOpacity onPress={() => changeQty(item.id, 1)} style={styles.qtyBtn}>
                        <Ionicons name="add" size={16} color={Colors.primary} />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            {/* Footer */}
            <View style={styles.modalFooter}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>{t.menuTotal} ({selectedCount} {t.menuItems})</Text>
                <Text style={styles.totalValue}>{formatVND(totalAmount)}</Text>
              </View>
              <View style={styles.footerBtns}>
                <TouchableOpacity onPress={() => setMenuVisible(false)} style={styles.cancelBtn}>
                  <Text style={styles.cancelBtnText}>{t.cancelTxBtn}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleConfirmOrder} style={[styles.confirmBtn, totalAmount === 0 && styles.confirmBtnDisabled]}>
                  <Ionicons name="checkmark-circle" size={18} color={Colors.onPrimary} />
                  <Text style={styles.confirmBtnText}>{t.menuConfirmOrder}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 40 },
  viewfinderSection: { alignItems: 'center', paddingTop: Spacing.xl, paddingBottom: Spacing.lg, paddingHorizontal: Spacing.xl },
  viewfinderBox: { width: 220, height: 220, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  corner: { position: 'absolute', width: 28, height: 28, borderColor: Colors.tertiaryGold, borderWidth: 3 },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
  scanLine: { position: 'absolute', width: '80%', height: 2, backgroundColor: Colors.tertiaryGold, opacity: 0.7 },
  scanHeadline: { fontSize: 15, fontWeight: '600', color: Colors.onPrimary, textAlign: 'center', marginBottom: 6 },
  scanSub: { fontSize: 12, color: Colors.primaryContainer, textAlign: 'center' },
  sampleSection: { paddingHorizontal: Spacing.xl },
  sampleTitle: { fontSize: 13, fontWeight: '700', color: Colors.primaryContainer, marginBottom: 12 },
  sampleList: { gap: 10 },
  sampleCard: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: Radius.lg, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  sampleLeft: { flex: 1, gap: 4 },
  sampleTopRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sampleName: { flex: 1, fontSize: 13, fontWeight: '700', color: Colors.onPrimary },
  sampleCategoryPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.pill, backgroundColor: Colors.goldContainer },
  sampleCategoryText: { fontSize: 10, fontWeight: '700', color: Colors.onTertiary },
  sampleBranch: { fontSize: 11, color: Colors.primaryContainer },
  menuHint: { fontSize: 11, color: Colors.tertiaryGold, fontWeight: '600', marginTop: 2 },
  scanSimulateBadge: { width: 36, height: 36, borderRadius: Radius.pill, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  torchIconBtn: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  torchIconBtnActive: { backgroundColor: Colors.tertiaryGold },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: Colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%' },
  modalHeader: { alignItems: 'center', paddingTop: 12, paddingBottom: 16, paddingHorizontal: Spacing.xl, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalHandleBar: { width: 40, height: 4, backgroundColor: Colors.border, borderRadius: 2, marginBottom: 12 },
  modalVenueName: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, textAlign: 'center' },
  modalBranchName: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  menuScroll: { maxHeight: 380 },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xl, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border },
  menuItemInfo: { flex: 1, gap: 3 },
  menuItemName: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  menuItemPrice: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  menuItemUnit: { fontSize: 11, fontWeight: '400', color: Colors.textSecondary },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: { width: 32, height: 32, borderRadius: Radius.pill, backgroundColor: Colors.secondaryContainer, justifyContent: 'center', alignItems: 'center' },
  qtyBtnDisabled: { backgroundColor: Colors.surfaceMuted },
  qtyText: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, minWidth: 20, textAlign: 'center' },
  modalFooter: { padding: Spacing.xl, borderTopWidth: 1, borderTopColor: Colors.border, gap: 12 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
  totalValue: { fontSize: 20, fontWeight: '700', color: Colors.primary },
  footerBtns: { flexDirection: 'row', gap: 10 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  cancelBtnText: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  confirmBtn: { flex: 2, paddingVertical: 14, borderRadius: Radius.md, backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  confirmBtnDisabled: { backgroundColor: Colors.textMuted },
  confirmBtnText: { fontSize: 14, fontWeight: '700', color: Colors.onPrimary },
});
