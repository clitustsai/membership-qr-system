# PLAN.md — Kế hoạch Triển khai Hệ thống Mobile App (iOS & Android) & Web Admin

> **Dự án:** Hệ thống Hội viên & Thanh toán QR đa dịch vụ (Nhà hàng, KTV, Massage)  
> **Tài liệu tham chiếu:** `DESIGN.md` (Screen ID `M01–M04`, `B01–B17`, `A01–A10`, `C01–C20`)  
> **Công nghệ yêu cầu:** Mobile dùng **React Native** (1 ứng dụng duy nhất cho iOS & Android) | Backend & Web Admin dùng **Node.js**  
> **Đa ngôn ngữ (i18n):** Hỗ trợ chuyển đổi mượt mà **Tiếng Việt (`vi`) – Tiếng Anh (`en`) – Tiếng Trung (`zh`)**  
> **Tiền tệ & Múi giờ mặc định:** `VND` | `Asia/Ho_Chi_Minh`

---

## 1. Tổng quan Kiến trúc Sản phẩm (3 Thành phần — 2 Sản phẩm Giao diện)

Hệ thống bám sát 100% yêu cầu kiến trúc 3 thành phần của khách hàng, tối ưu chi phí vận hành và phát hành Store bằng cách gộp (B) và (A) vào **cùng 1 ứng dụng React Native** và phân quyền giao diện ngay sau khi đăng nhập từ phía server:

| Thành phần | Nền tảng | Đối tượng sử dụng | Phạm vi nghiệp vụ cốt lõi |
| :--- | :--- | :--- | :--- |
| **B — App Hội viên / Khách hàng** | React Native (iOS & Android) | Người tiêu dùng | Đăng nhập, chuyển đổi ngôn ngữ (Việt–Anh–Trung), xem số dư, nạp tiền theo gói, tìm kiếm cơ sở (Nhà hàng, KTV, Massage), quét mã QR thanh toán / xuất mã QR hội viên xác nhận trừ tiền, xem lịch sử giao dịch. |
| **A — App Đối tác / Thu ngân** | Chung app React Native với B (phân quyền theo role từ Backend) | Chủ cơ sở, Quản lý, Thu ngân | Chọn cơ sở/chi nhánh, quét mã hội viên & nhập số tiền gửi yêu cầu trừ tiền, tạo mã QR giao dịch tại quầy (theo D-05), theo dõi doanh thu và lịch sử giao dịch tại quán theo thời gian thực. |
| **C — Web Admin Quản trị** | Web Desktop Responsive (Node.js ecosystem) | Chủ nền tảng, Vận hành, Tài chính | Quản lý hội viên & đối tác, cấu hình gói nạp, cài đặt % chiết khấu/phí/hoa hồng, theo dõi sổ cái giao dịch, import & duyệt đối soát dòng tiền, quản lý phân quyền (RBAC) và audit log. |

**Nguyên tắc phân quyền gộp 1 App:**
- Client chỉ hiển thị workspace tương ứng với danh sách role do Backend Node.js trả về (`MEMBER`, `MERCHANT_OWNER`, `MERCHANT_MANAGER`, `CASHIER`).
- Tài khoản có cả 2 nhóm quyền được chuyển chế độ trong mục Tài khoản; việc chuyển chế độ chỉ đổi giao diện và tải lại phạm vi cơ sở/chi nhánh từ server, tuyệt đối không tự cấp quyền ở phía client.
- Mọi API Backend đều xác thực JWT + Role + Scope (`merchantId`, `branchId`) độc lập.

---

## 2. Kiến trúc Kỹ thuật Đề xuất (React Native & Node.js)

| Lớp hệ thống | Công nghệ đề xuất | Vai trò & Lý do lựa chọn |
| :--- | :--- | :--- |
| **Mobile App (B + A)** | React Native + TypeScript (Expo hoặc RN CLI), React Navigation, TanStack Query, Zustand | Chung 1 codebase iOS & Android; tách 2 navigator độc lập cho Workspace B và Workspace A; quản lý cache/polling trạng thái giao dịch ổn định. |
| **Đa ngôn ngữ (Mobile & Web)** | `i18next` + `react-i18next` (`vi`, `en`, `zh-CN`), lưu lựa chọn vào AsyncStorage/LocalStorage & đồng bộ `user.preferredLocale` trên server | Chuyển ngôn ngữ tức thì không cần khởi động lại app; hỗ trợ đồng bộ ngôn ngữ cho push notification và thông báo lỗi từ Backend. |
| **QR & Bảo mật Mobile** | `react-native-vision-camera` (quét QR), `react-native-qrcode-svg` (hiển thị QR động), SecureStore/Keychain | Quét QR tốc độ cao tại quầy thiếu sáng (KTV/Massage), lưu token an toàn, hỗ trợ PIN/Sinh trắc học xác nhận giao dịch. |
| **Backend API** | Node.js + TypeScript (**NestJS** hoặc Express cấu trúc modular), REST API + WebSocket/SSE (realtime trạng thái chờ xác nhận A↔B) | Phù hợp đội ngũ Node.js; phân module rõ (Auth, Wallet, Merchant, Payment, Commission, Reconciliation, i18n, Audit). |
| **Cơ sở dữ liệu & Cache** | **PostgreSQL** (Prisma/TypeORM) + **Redis** | PostgreSQL đảm bảo ACID cho sổ cái ví (`WalletLedgerEntry`), khóa dòng (`SELECT FOR UPDATE`) tránh trừ tiền trùng; Redis xử lý TTL mã QR động, OTP rate-limit, idempotency key. |
| **Web Admin (C)** | React + TypeScript (Vite hoặc Next.js trên Node.js), Tailwind CSS / Ant Design hoặc TanStack Table | Hiển thị bảng dữ liệu tài chính mật độ cao, bộ lọc phức tạp, drawer chi tiết giao dịch/đối soát, preview cấu hình gói nạp và công thức %. |
| **Hạ tầng & Lưu trữ** | Docker, S3-compatible storage (ảnh cơ sở, file statement đối soát), Firebase Cloud Messaging (FCM) | Lưu trữ ảnh cơ sở và bản gốc file đối soát kèm hash kiểm chứng; đẩy thông báo xác nhận thanh toán tức thời. |

---

## 3. Đặc tả Tính năng Đa ngôn ngữ (Việt – Anh – Trung)

Đáp ứng yêu cầu chuyển đổi 3 ngôn ngữ **Tiếng Việt (`vi`) – Tiếng Anh (`en`) – Tiếng Trung giản thể (`zh-CN`)** xuyên suốt hệ thống:

1. **Vị trí chuyển đổi ngôn ngữ:**
   - **Mobile App (M02 & Shared Account):** Nút chuyển nhanh (`VI | EN | 中文`) ngay tại màn hình Đăng nhập (`M02`) để người dùng chọn trước khi vào app, và trong mục **Tài khoản / Cài đặt** (áp dụng chung cho cả B và A).
   - **Web Admin (C01 & Topbar):** Bộ chọn ngôn ngữ tại màn hình Đăng nhập (`C01`) và thanh Topbar để vận hành/quản trị viên đa quốc gia sử dụng.
2. **Phạm vi đa ngôn ngữ:**
   - **Giao diện tĩnh (UI Copy):** 100% nhãn nút, menu, tiêu đề, thông báo trạng thái giao dịch, thông báo lỗi validation, mô tả quyền camera.
   - **Dữ liệu động từ Web Admin (Content i18n):** Lưu dạng JSON đa ngôn ngữ (`{ vi, en, zh }`) cho: tên danh mục dịch vụ (Nhà hàng / Restaurant / 餐厅, KTV, Massage / 按摩), tên & mô tả cơ sở, địa chỉ hiển thị, tên & điều khoản gói nạp. Tự động fallback về `vi` nếu thiếu bản dịch.
   - **Thông báo & Lỗi từ Backend:** API đọc header `Accept-Language` hoặc `user.preferredLocale` để trả thông báo lỗi thân thiện và gửi push notification đúng ngôn ngữ người dùng đang chọn.
3. **Typography & Định dạng hiển thị:**
   - Giữ font **Be Vietnam Pro** cho tiếng Việt/Anh và bổ sung fallback **Noto Sans SC / PingFang SC** cho tiếng Trung (`zh-CN`) để nét chữ sắc nét, không bị vỡ khung nút hoặc bảng.
   - **Tiền tệ:** Giữ nguyên đơn vị `VND` và số tiền gốc (`1.250.000 ₫` hoặc `1,250,000 VND` theo chuẩn hiển thị nhất quán, không tự quy đổi tỷ giá ngoại tệ).
   - **Ngày giờ:** Chuẩn hóa theo múi giờ `Asia/Ho_Chi_Minh`.

---

## 4. Danh mục Tính năng Cốt lõi theo Yêu cầu Khách hàng (MVP Scope)

### 4.1. Phân hệ Dùng chung trên Mobile App (`M01–M04` & Account)

| Mã | Tính năng | Chi tiết nghiệp vụ & Ràng buộc kỹ thuật | Màn hình (`DESIGN.md`) |
| :--- | :--- | :--- | :--- |
| SH-01 | Khởi động & Khôi phục phiên | Kiểm tra token, tải ngôn ngữ đã lưu (`vi`/`en`/`zh`), gọi `/me` lấy danh sách role và tự điều hướng đúng workspace. | `M01` |
| SH-02 | Đăng nhập SĐT + OTP | Nhập SĐT, gửi OTP có rate-limit & cooldown, xác thực OTP, xử lý tài khoản bị khóa/chưa đăng ký; có nút chọn ngôn ngữ `VI/EN/中文`. | `M02`, `M03` |
| SH-03 | Phân quyền & Chuyển Workspace | 1 role vào thẳng B hoặc A; nhiều role mở màn chọn workspace hoặc chuyển trong Tài khoản; kiểm tra lại scope từ server khi chuyển. | `M04` |
| SH-04 | Tài khoản & Cài đặt chung | Thông tin cá nhân cơ bản, đổi ngôn ngữ (Việt–Anh–Trung), cài đặt thông báo, PIN/Sinh trắc học xác nhận giao dịch, đăng xuất. | Shared Account |

### 4.2. Phân hệ B — App Hội viên / Khách hàng (`B01–B17`)

| Mã | Tính năng | Chi tiết nghiệp vụ & Ràng buộc kỹ thuật | Màn hình (`DESIGN.md`) |
| :--- | :--- | :--- | :--- |
| MB-01 | Trang chủ & Tổng quan Ví | Hiển thị **Số dư khả dụng** (ẩn/hiện), tách riêng **Số dư thưởng/ưu đãi** (nếu có theo D-04), lối tắt Nạp tiền / Quét mã / Tìm cơ sở, cơ sở nổi bật và 3 giao dịch gần nhất. | `B01` |
| MB-02 | Danh sách gói nạp & Nạp tiền | Hiển thị gói nạp cấu hình từ Admin (số tiền nạp, tiền thưởng tách riêng, điều kiện), tạo `TopupOrder` idempotent, chuyển sang cổng thanh toán/ngân hàng tích hợp. | `B02`, `B03` |
| MB-03 | Xác nhận & Kết quả Nạp tiền | Trạng thái chờ xác nhận (`PENDING`), polling/webhook xác thực từ Backend; chỉ cộng ví và báo Thành công khi server xác nhận webhook hợp lệ; xử lý Thất bại/Hết hạn. | `B04`, `B05` |
| MB-04 | Khám phá & Tìm kiếm cơ sở | Danh mục cố định **Nhà hàng, KTV, Massage**; tìm theo tên/từ khóa (hỗ trợ đa ngôn ngữ), lọc theo danh mục/khu vực/khoảng cách (nếu có tọa độ). | `B06`, `B07` |
| MB-05 | Chi tiết cơ sở dịch vụ | Ảnh cover/gallery, tên, loại hình, địa chỉ, mô tả, giờ mở cửa/liên hệ (nếu có), nút **Quét mã thanh toán** khi cơ sở đang active. | `B08` |
| MB-06 | Quét mã QR cơ sở để thanh toán (B → A) | Xin quyền camera, bật đèn flash, quét QR động của cơ sở, validate token/hạn dùng; hiển thị màn Review (tên quán, chi nhánh, số tiền, chiết khấu, số dư sau thanh toán), xác nhận PIN/biometric và nhận biên nhận. | `B09`, `B10`, `B11`, `B12`, `B13` |
| MB-07 | Xuất mã QR hội viên & Xác nhận trừ tiền (A → B) | Tạo mã QR động dùng 1 lần (one-time token, TTL ngắn, không chứa số dư/dữ liệu cá nhân); khi thu ngân gửi yêu cầu trừ tiền, bật màn xác nhận số tiền + PIN/biometric (Chấp nhận / Từ chối). | `B16` |
| MB-08 | Lịch sử ví & Chi tiết giao dịch | Lọc theo Tất cả / Nạp tiền / Thanh toán và khoảng thời gian; xem chi tiết mã giao dịch, breakdown chiết khấu/phí, trạng thái. | `B14`, `B15` |
| MB-09 | Trung tâm Thông báo | Nhận thông báo nạp tiền, thanh toán thành công/thất bại và yêu cầu xác nhận trừ tiền từ thu ngân (đúng ngôn ngữ `vi`/`en`/`zh`). | `B17` |

### 4.3. Phân hệ A — App Đối tác / Thu ngân (`A01–A10`)

| Mã | Tính năng | Chi tiết nghiệp vụ & Ràng buộc kỹ thuật | Màn hình (`DESIGN.md`) |
| :--- | :--- | :--- | :--- |
| MC-01 | Dashboard Doanh thu tại quán | Gắn nhãn rõ chế độ **ĐỐI TÁC**, bộ chọn chi nhánh theo quyền; KPI hôm nay (số giao dịch thành công, tổng thanh toán, phí/chiết khấu, thực nhận ước tính) và danh sách giao dịch trong ngày. | `A01` |
| MC-02 | Quét mã hội viên & Nhập tiền (A → B) | Quét QR động của hội viên, hiển thị tên/mã hội viên đã che bớt (masking, không lộ số dư), bàn phím nhập số tiền VND, xem trước phí/chiết khấu (theo quyền) và gửi yêu cầu trừ tiền. | `A02`, `A03` |
| MC-03 | Chờ hội viên xác nhận & Kết quả | Theo dõi trạng thái realtime/polling (`Chờ hội viên xác nhận` → `Đang xử lý` → `Thành công / Từ chối / Hết hạn / Không đủ số dư`); hỗ trợ hủy khi còn pending; khóa bấm gửi trùng khi mạng chập chờn. | `A04`, `A05`, `A06` |
| MC-04 | Tạo mã QR thu tiền tại quầy (B → A) | Nhập số tiền hóa đơn tạo QR giao dịch gắn chi nhánh & thời hạn để khách dùng B quét thanh toán (kích hoạt theo chốt D-05). | `A07` |
| MC-05 | Lịch sử & Chi tiết giao dịch quán | Lọc theo Hôm nay / 7 ngày / ngày tùy chọn, trạng thái, thu ngân (theo quyền); xem breakdown gross, chiết khấu, phí nền tảng, thực nhận dự kiến. | `A08`, `A09` |
| MC-06 | Chọn chi nhánh & Quản lý phiên | `MERCHANT_OWNER` / `MERCHANT_MANAGER` đổi chi nhánh được phân công; `CASHIER` bị khóa đúng phạm vi cơ sở/ca được gán. | `A10` |

### 4.4. Phân hệ C — Web Admin Quản trị (`C01–C20`)

| Mã | Module | Chi tiết nghiệp vụ & Ràng buộc kỹ thuật | Màn hình (`DESIGN.md`) |
| :--- | :--- | :--- | :--- |
| AD-01 | Đăng nhập & Tổng quan (Dashboard) | Đăng nhập email/mật khẩu (+ MFA tùy chọn), bộ chọn ngôn ngữ `VI/EN/中文`; KPI tổng hội viên, cơ sở hoạt động, tổng nạp, tổng thanh toán, khoản chờ đối soát; biểu đồ 2D theo ngày và danh sách cảnh báo lệch đối soát. | `C01`, `C02` |
| AD-02 | Quản lý Hội viên | Tìm kiếm theo SĐT/tên/mã; xem hồ sơ, tổng hợp số dư ví, sổ cái bút toán (`WalletLedgerEntry`), lịch sử giao dịch; khóa/mở khóa tài khoản (không cho sửa thẳng số dư). | `C03`, `C04` |
| AD-03 | Quản lý Đối tác, Chi nhánh & Danh mục | Quản lý cơ sở Nhà hàng/KTV/Massage (nhập tên/mô tả 3 ngôn ngữ `vi`/`en`/`zh`), quản lý chi nhánh, phân quyền nhân viên thu ngân/quản lý, gán chính sách phí. | `C05`, `C06`, `C07` |
| AD-04 | Cấu hình Gói nạp | Tạo/sửa/tạm dừng gói nạp (tên & điều khoản 3 ngôn ngữ, số tiền nạp, tiền thưởng tách biệt, thời gian hiệu lực, giới hạn); có khung Live Preview giống màn `B02`; thay đổi chỉ áp dụng cho lệnh nạp mới. | `C08`, `C09` |
| AD-05 | Cài đặt % Chiết khấu / Phí / Hoa hồng | Tách rõ 3 loại rule: `MEMBER_DISCOUNT` (chiết khấu hội viên), `PLATFORM_COMMISSION` (hoa hồng nền tảng), `PARTNER_FEE` (phí đối tác); chọn phạm vi (toàn hệ thống/danh mục/cơ sở/chi nhánh), độ ưu tiên, giới hạn trần/sàn, khung **Preview công thức tính** và cảnh báo xung đột rule. | `C10`, `C11` |
| AD-06 | Quản lý Sổ cái & Giao dịch | Tra cứu theo mã giao dịch/hội viên/cơ sở/mã cổng thanh toán; lọc loại giao dịch, trạng thái, ngày; xem timeline chi tiết, webhook log, breakdown tài chính (không cho sửa giao dịch đã chốt). | `C12`, `C13` |
| AD-07 | Đối soát & Duyệt dòng tiền | Tạo kỳ đối soát, import file sao kê CSV/XLSX (lưu bản gốc + hash), tự động so khớp nội bộ vs. sao kê (`MATCHED`, `MISMATCH`, `UNMATCHED`), drawer xử lý chênh lệch có ghi chú/chứng từ, quy trình gửi duyệt & Phê duyệt/Từ chối (hỗ trợ maker-checker theo D-09). | `C14`, `C15`, `C16`, `C17` |
| AD-08 | Phân quyền RBAC, Audit Log & Tích hợp | Quản lý tài khoản Admin theo vai trò (Super Admin, Operations, Finance Maker, Finance Approver, Auditor); nhật ký audit before/after cho mọi thao tác nhạy cảm; trang trạng thái cổng thanh toán/webhook (ẩn secret key). | `C18`, `C19`, `C20` |

---

## 5. Ranh giới Phạm vi (Mở rộng & Ngoài phạm vi MVP)

- **Tính năng đề xuất mở rộng (Phase 2 — chỉ làm khi khách duyệt bổ sung):** Yêu thích cơ sở, Bản đồ & chỉ đường, Hoàn/hủy giao dịch & đảo bút toán (`REVERSED`), Phiếu khiếu nại tranh chấp, Báo cáo theo ca nhân viên, Xuất báo cáo CSV/XLSX/PDF nâng cao, Cấu hình hạn mức giao dịch, Cổng tự đăng ký đối tác (self-service onboarding + KYC).
- **Ngoài phạm vi hiện tại (Out-of-scope):** Đặt bàn/đặt phòng/đặt lịch (booking), quản lý kho & POS bán hàng đầy đủ, chấm công nhân sự, chuyển tiền giữa các hội viên (P2P), rút tiền về ngân hàng (trừ khi D-03 yêu cầu khác), vay/ứng tiền, tích điểm/phân hạng VIP phức tạp, chat/mạng xã hội.

---

## 6. Thiết kế Dữ liệu & Quy tắc An toàn Tài chính (Backend Node.js)

### 6.1. Các thực thể cốt lõi (PostgreSQL)

- **Người dùng & Quyền:** `users` (kèm `preferred_locale`), `role_assignments`, `merchant_staff`.
- **Ví & Sổ cái (Immutable Ledger):** `member_wallets`, `wallet_ledger_entries` (chỉ ghi thêm debit/credit, không sửa/xóa), `topup_packages` (kèm cột `translations` JSONB cho `vi`/`en`/`zh`), `topup_orders`.
- **Đối tác:** `categories`, `merchants`, `branches` (kèm `translations` JSONB cho `vi`/`en`/`zh`).
- **Thanh toán & Chính sách:** `payment_intents` (kèm `qr_token_hash`, `expires_at`, `idempotency_key`), `payment_transactions` (lưu snapshot `gross_amount`, `member_discount`, `payable_amount`, `platform_fee`, `merchant_net_amount`, `rule_version_id`), `commission_rules`.
- **Đối soát & Kiểm toán:** `settlement_batches`, `reconciliation_items`, `audit_events`.

### 6.2. Quy tắc bắt buộc khi lập trình

1. **Idempotency tuyệt đối:** Mọi API tạo lệnh nạp, xác nhận thanh toán và nhận webhook từ cổng thanh toán đều dùng `idempotency_key` / `provider_ref` unique constraint để không bao giờ cộng hoặc trừ tiền 2 lần.
2. **Bảo mật mã QR:** Mã QR là token ngẫu nhiên ký số hoặc opaque token lưu Redis có TTL ngắn (ví dụ 60–120 giây), dùng 1 lần duy nhất; không nhúng số dư hay thông tin nhạy cảm vào chuỗi QR.
3. **Tính toàn vẹn số dư:** Dùng database transaction + row-level lock trên `member_wallets` khi trừ tiền; giao dịch lỗi/timeout giữ trạng thái `PROCESSING` để truy vấn lại, không tự suy đoán thành công ở client.
4. **Snapshot lịch sử:** Mọi thay đổi gói nạp hoặc % chiết khấu chỉ áp dụng cho giao dịch mới; giao dịch cũ giữ nguyên giá trị snapshot tại thời điểm phát sinh.

---

## 7. Danh sách Điểm Cần Khách hàng Chốt Trước Khi Code Production

| Mã | Nội dung cần chốt | Ảnh hưởng trực tiếp |
| :--- | :--- | :--- |
| **D-01 – D-03** | Mô hình pháp lý ví/tài khoản trả trước (liên kết cổng trung gian nào, có cho rút/hoàn tiền hay hạn dùng không). | Tích hợp cổng thanh toán, KYC, Nghị định 52/2024/NĐ-CP & Thông tư 40/2024/TT-NHNN (sửa đổi bởi 41/2025 & 22/2026/TT-NHNN). |
| **D-04** | Gói nạp có tặng tiền thưởng riêng không và điều kiện sử dụng tiền thưởng. | Cấu trúc tách 2 loại số dư trong `member_wallets` và UI `B01`/`B02`. |
| **D-05 – D-06** | Ưu tiên chiều quét QR `B → A`, `A → B` hay chạy song song cả hai; mức độ bắt buộc xác nhận PIN/biometric. | Luồng chính tại quầy và màn hình `A07`/`B16`. |
| **D-07** | Định nghĩa chính xác % chiết khấu hội viên, hoa hồng nền tảng, phí đối tác và bên chịu phí. | Công thức tính trong `CommissionRule` và màn preview `C11`. |
| **D-08 – D-09** | Chu kỳ thanh toán (settlement) cho đối tác, định dạng file sao kê đối soát và quy trình duyệt 1 cấp hay 2 cấp (maker-checker). | Parser import `C15` và rào chắn duyệt `C17`. |
| **D-10** | Xác nhận danh sách cơ sở chỉ phục vụ tìm kiếm + thanh toán (chưa bao gồm đặt bàn/đặt phòng). | Khóa phạm vi `B06–B08` và `C05–C06`. |
| **D-11** | Quy chuẩn dịch thuật 3 ngôn ngữ (`vi` / `en` / `zh-CN`): bản dịch tĩnh & nội dung cơ sở/gói nạp do khách cung cấp hay đội dự án dịch mẫu rồi khách duyệt. | Tiến độ hoàn thiện bộ từ điển i18n và QA hiển thị chữ Trung. |

---

## 8. Lộ trình Triển khai (Implementation Phases)

| Giai đoạn | Hạng mục trọng tâm | Đầu ra nghiệm thu (Exit Criteria) |
| :--- | :--- | :--- |
| **Phase 0: Chốt nghiệp vụ & Thiết kế** | Chốt D-01…D-11; hoàn thiện prototype UI trên Google Stitch từ `DESIGN.md`; chốt đặc tả API & bộ thuật ngữ 3 ngôn ngữ `vi`/`en`/`zh`. | Tài liệu nghiệp vụ & thiết kế UI được khách ký duyệt; bộ file dịch `vi.json`, `en.json`, `zh.json` bản v1. |
| **Phase 1: Nền tảng & Core Backend** | Khởi tạo monorepo/repo **Node.js** (PostgreSQL, Redis, Auth OTP, RBAC, i18n middleware, Audit log) và khung app **React Native** (1 app shell, bộ chuyển ngôn ngữ, phân nhánh điều hướng B/A). | Đăng nhập OTP, phân quyền B/A, đổi ngôn ngữ Việt–Anh–Trung chạy mượt trên iOS & Android. |
| **Phase 2: Phân hệ Hội viên (B) & Ví** | Xây dựng Ví, Sổ cái ledger, danh sách gói nạp, tích hợp cổng thanh toán (sandbox + webhook), Danh mục & tìm kiếm Nhà hàng/KTV/Massage, lịch sử giao dịch. | Hoàn tất luồng nạp tiền end-to-end có xác nhận webhook, tra cứu cơ sở 3 ngôn ngữ và xem sổ lịch sử. |
| **Phase 3: Thanh toán QR hai chiều & Phân hệ Đối tác (A)** | Luồng `B → A` (quét QR quán), luồng `A → B` (quét QR động hội viên + realtime chờ xác nhận + PIN/biometric), Dashboard doanh thu quán và chọn chi nhánh. | Test đầy đủ happy path & edge cases (hết hạn QR, không đủ số dư, từ chối, rớt mạng, chống trừ trùng). |
| **Phase 4: Web Admin Quản trị (C)** | Xây dựng Web Admin (Node.js/React): Dashboard KPI, Quản lý Hội viên/Đối tác (nhập liệu 3 ngôn ngữ), Cấu hình gói nạp, Chính sách % + Preview, Sổ cái giao dịch, Đối soát & Duyệt dòng tiền, RBAC & Audit log. | Chạy trọn luồng cấu hình gói/phí → phát sinh giao dịch trên App → import sao kê & duyệt đối soát trên Web Admin. |
| **Phase 5: Kiểm thử, Bảo mật & Đưa lên Store** | UAT cùng khách hàng trên đủ 3 ngôn ngữ `vi`/`en`/`zh`; kiểm thử tải & bảo mật tài chính; cấu hình bản build phát hành App Store & Google Play (1 ứng dụng duy nhất). | Vượt qua toàn bộ checklist nghiệm thu, không còn lỗi nghiêm trọng; sẵn sàng Go-live Production. |
