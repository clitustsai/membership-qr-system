# Multi-Service Membership & QR Payment System - Mobile Expo App

Ứng dụng di động Expo React Native hoàn chỉnh, tối ưu hoá Safe Area chuyên sâu cho **Realme Q5 Pro (Camera đục lỗ góc trên bên trái)** và **iPhone (Notch & Dynamic Island)**, áp dụng 100% Stitch Design System Theme.

---

## 📱 Điểm Nhấn Kiến Trúc & Thiết Bị (Device Safe Area Optimization)

### 1. Tối ưu hoá cho Realme Q5 Pro (RMX3372)
- **Màn hình**: 6.62" AMOLED 120Hz (1080 x 2400, tỉ lệ 20:9).
- **Camera đục lỗ (Punch-hole)**: Góc trên bên trái (`top: 12px, left: 20px`).
- **Xử lý khoảng đệm an toàn**:
  - `topInset`: Tự động tính toán động (`insets.top > 0 ? insets.top : 38px`), đảm bảo tiêu đề, icon thanh điều hướng và avatar không bao giờ bị camera đục lỗ che khuất (`punchHoleOffset: 32px`).
  - `bottomInset`: Tối ưu thanh cử chỉ Android Gesture Navigation Bar (`insets.bottom > 0 ? insets.bottom : 22px`).
  - `left / right`: Giữ khoảng cách an toàn 18px với viền cong màn hình AMOLED.

### 2. Tối ưu hoá cho iPhone (Dynamic Island & Notch)
- **Dynamic Island (iPhone 14/15/16 Pro)**: `topInset: 54px`, `bottomInset: 34px` (tránh Home Indicator bar).
- **Thanh chuyển đổi chế độ thiết bị nhanh (Device Simulation Toggle)**:
  - Cho phép người kiểm thử chuyển đổi trực tiếp trên thanh Header giữa `Q5 Pro` (Realme) và `iOS` (Dynamic Island) để kiểm chứng vị trí punch-hole và vùng an toàn ngay trên web/simulator.

---

## 🎨 Stitch Design System Theme (100% Match)

- **Primary Emerald**: `#154C43`, Hover `#0F3D36`, Container `#DCEFE9`, On-Primary `#FFFFFF`
- **Secondary Teal**: `#2D7567`, Container `#E6F3EF`
- **Tertiary Gold**: `#C6A56B`, Container `#F4EBDD`, On-Tertiary `#342817`
- **Dark Emerald Card**: `#0D332D`
- **Background**: `#F6F7F4`, Surface `#FFFFFF`, Border `#DFE7E2`
- **Feedback**: Success `#1D8157`, Warning `#A96E18`, Error `#B83D43`, Info `#326A9B`
- **Radius**: Thẻ bo góc 14px, 18px, 24px; Nút bấm dạng con nhộng (Pill): 999px.

---

## 🌐 Đa Ngôn Ngữ Tức Thì (VI | EN | ZH)

- Nút chuyển đổi nhanh ở Header:
  - 🇻🇳 `VI` (Tiếng Việt)
  - 🇬🇧 `EN` (English)
  - 🇨🇳 `ZH` (中文)
- Chuyển đổi ngôn ngữ thời gian thực trên toàn bộ form, nút bấm, thông báo và modal.

---

## 🔐 Phân Hệ Đăng Nhập & Đăng Ký (Authentication)

### 1. Đăng ký thành viên mới (`RegisterScreen`)
- Họ và tên, Số điện thoại.
- Email (kèm nút điền nhanh `anmsat8@gmail.com`).
- Mã PIN bảo mật 6 số giao dịch.
- Nút "Gửi mã xác thực qua Email" (`POST /api/auth/send-otp` với purpose `REGISTER`).
- Ô nhập mã OTP 6 số.
- Nút "Đăng ký tài khoản" (`POST /api/auth/register`).

### 2. Đăng nhập (`LoginScreen`)
- Nhập Email hoặc SĐT.
- Nhận và nhập mã OTP 6 số (`POST /api/auth/verify-otp`).
- **Nút "Đăng nhập nhanh 1-chạm" (Demo)**:
  - 🟢 Hội viên Minh Anh: `0901234821` / `anmsat8@gmail.com`
  - 🟡 Thu ngân Trần B.: `cashier@demo.com`
  - 🔵 Chủ quán KTV: `owner@demo.com`

---

## 💳 Phân Hệ B — App Hội Viên (Screens B01–B17)

- **`B01` Home**: Thẻ VIP Dark Emerald, số dư khả dụng (ẩn/hiện với icon mắt), số dư ưu đãi (`150.000 đ`), 4 nút thao tác nhanh (Nạp tiền, Quét mã, Mã của tôi, Lịch sử), danh mục cơ sở (Nhà hàng, KTV, Massage), danh sách giao dịch gần nhất.
- **`B02/B03` Nạp tiền SePay VietQR**: Chọn gói nạp (500k, 1M, 2M, 5M) hoặc nhập số tiền tùy chọn. Modal SePay VietQR hiển thị mã QR, thông tin ngân hàng MBBank, số tài khoản, mã lệnh `NAP...`, nút sao chép, cảnh báo lắng nghe realtime và nút giả lập nạp tiền thành công.
- **`B09` Quét QR**: Khung kính ngắm camera với 4 góc viền vàng kim, thanh quét laser, nút bật tắt đèn Flash, danh sách quét thử các chi nhánh mẫu (Hoàng Yến Cuisine, Kingdom KTV Luxury, An Nam Traditional Spa).
- **`B10` Xác nhận thanh toán**: Xem chi tiết hoá đơn gốc, chiết khấu hội viên (10%), số tiền thực trả, số dư sau thanh toán, modal bàn phím nhập mã PIN 6 số.
- **`B12` Biên nhận**: Biểu tượng Checkmark xanh ngọc, số tiền lớn, mã giao dịch, thời gian, cơ sở, tiền tiết kiệm, nút quay về trang chủ.
- **`B16` Mã thanh toán hội viên**: Mã QR động dùng 1 lần với thanh đếm ngược 120s và nút làm mới mã ngay.
- **`B14` Lịch sử giao dịch**: Bộ lọc 3 tab: Tất cả / Nạp tiền / Thanh toán.

---

## 💼 Phân Hệ A — App Thu Ngân / Đối Tác (Screens A01–A10)

- **Header Role Switcher**: Chuyển đổi qua lại 1-chạm giữa **Chế độ Hội Viên** và **Chế độ Thu Ngân**.
- **`A01` Dashboard**: Doanh thu hôm nay (`12.450.000 đ`), tổng đơn, phí sàn 5%, thực nhận ước tính, bộ chọn chi nhánh đang hoạt động, danh sách giao dịch quầy.
- **`A03` Tạo yêu cầu thanh toán (A -> B)**: Nhập SĐT/mã hội viên (có nút điền nhanh Minh Anh `0901234821`), bàn phím số toàn màn hình nhập tiền VND, xem trước chiết khấu 10%, gửi yêu cầu.
- **`A04` Chờ hội viên xác nhận**: Countdown 120s, spinner xoay, thông tin hoá đơn, nút giả lập hội viên đã bấm duyệt & nhập PIN.
- **`A07` Mã QR cơ sở tại quầy**: Standee QR viền vàng đặt tại bàn/quầy thu ngân kèm bộ chọn số bàn/phòng (Bàn 01, Bàn 08, VIP 02...).

---

## 🚀 Hướng Dẫn Khởi Chạy

```bash
# Từ thư mục gốc dự án:
npm run dev:mobile

# Hoặc từ thư mục mobile:
cd mobile
npm start

# Mở trên trình duyệt web:
npm run web

# Kiểm tra TypeScript type safety:
npm run typecheck
```
