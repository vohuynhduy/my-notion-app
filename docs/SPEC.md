# SPEC — NotionFlow (Ghi chú & Quản lý công việc)

> **Phiên bản:** v1.0  
> **Đường dẫn web:** https://duy-notion.netlify.app  
> **Đối tượng sử dụng:** Cá nhân hoặc từng thành viên trong team (mỗi người có không gian riêng)

---

## 1. Phân quyền người dùng

| Vai trò | Được phép làm gì? |
| :--- | :--- |
| **Người chưa đăng nhập** | Chỉ thấy màn hình Đăng nhập / Đăng ký, không xem được dữ liệu bên trong |
| **Thành viên đã đăng nhập** | Xem, tạo, sửa, xóa toàn bộ trang ghi chú và công việc **của riêng mình** (không thấy dữ liệu của người khác) |

---

## 2. Sơ đồ luồng nghiệp vụ (Swimlane)

### Luồng A: Đăng nhập và mở không gian làm việc
```mermaid
flowchart LR
    subgraph User["Người dùng"]
        U1["Mở web & nhập email, mật khẩu"] --> U2["Xem danh sách trang & bảng công việc"]
    end

    subgraph System["Hệ thống"]
        S1["Kiểm tra tài khoản hợp lệ"] --> S2["Tải toàn bộ ghi chú & công việc của đúng người này"]
    end

    U1 --> S1
    S2 --> U2
```

### Luồng B: Tạo ghi chú & gắn công việc liên quan
```mermaid
flowchart LR
    subgraph User["Người dùng"]
        A1["Bấm + Tạo trang ghi chú mới"] --> A2["Gõ tiêu đề, nội dung / checklist"]
        A2 --> A3["Thêm nhanh công việc ở cuối trang"]
    end

    subgraph System["Hệ thống"]
        B1["Tự động lưu sau 0.5 giây"] --> B2["Gắn công việc vào trang & đẩy lên bảng Kanban"]
    end

    A2 --> B1
    A3 --> B2
```

### Luồng C: Kéo thả đổi trạng thái công việc (Kanban)
```mermaid
flowchart LR
    subgraph User["Người dùng"]
        C1["Kéo thẻ công việc từ Cần làm sang Đang làm / Hoàn thành"]
    end

    subgraph System["Hệ thống"]
        D1["Lưu trạng thái mới vào Database"] --> D2["Cập nhật lại số việc chưa xong ở thanh bên trái"]
    end

    C1 --> D1
```

*(Ghi chú: Khi dự án có nhiều phòng ban/vai trò như Nhân viên → Quản lý → Kế toán, sơ đồ sẽ tự động chia thành nhiều làn riêng cho từng vai trò để nhìn phát biết ngay ai làm bước nào.)*

---

## 3. Cấu trúc dữ liệu (Dim / Fact)

### Bảng `pages` (Lưu các trang ghi chú)
| Tên trường | Ý nghĩa | Bắt buộc? |
| :--- | :--- | :--- |
| `id` | Mã định danh duy nhất của trang | Có |
| `user_id` | Mã người sở hữu trang | Có |
| `title` | Tiêu đề trang | Có |
| `icon` | Biểu tượng cảm xúc (VD: 📄, 🚀) | Có |
| `content` | Nội dung ghi chú / checklist | Không |
| `is_favorite` | Đánh dấu trang yêu thích (Ghim lên đầu) | Có |

### Bảng `tasks` (Lưu các công việc)
| Tên trường | Ý nghĩa | Danh sách giá trị (Droplist) |
| :--- | :--- | :--- |
| `id` | Mã định danh duy nhất của công việc | — |
| `user_id` | Mã người sở hữu công việc | — |
| `page_id` | Liên kết tới trang ghi chú (nếu có) | Chọn từ danh sách `pages` |
| `title` | Tên công việc | — |
| `description` | Mô tả chi tiết | — |
| `status` | Trạng thái tiến độ | **Cần làm**, **Đang làm**, **Hoàn thành** |
| `priority` | Mức độ ưu tiên | **Thấp**, **Trung bình**, **Cao** |
| `due_date` | Hạn chót hoàn thành | Ngày (YYYY-MM-DD) |

### Quy tắc xử lý dữ liệu
* **Khi xóa 1 trang ghi chú**: Các công việc đang gắn với trang đó **không bị xóa theo**, chỉ tự động bỏ liên kết.
* **Số đếm công việc ở thanh bên trái**: Chỉ đếm các công việc đang ở trạng thái **Cần làm** và **Đang làm** (không đếm **Hoàn thành**).

---

## 4. Danh sách màn hình chính

| Màn hình | Người dùng làm được gì? |
| :--- | :--- |
| **Đăng nhập / Đăng ký** | Tạo tài khoản mới, xác nhận email, đăng nhập |
| **Thanh bên trái (Sidebar)** | Tìm kiếm trang, xem mục Yêu thích, tạo trang mới, xem số việc chưa xong, đổi chế độ Sáng / Tối |
| **Trang ghi chú (Docs)** | Đổi icon, viết nội dung/checklist, chuyển chế độ Xem trước để tick trực tiếp, tự động lưu, thêm công việc gắn với trang |
| **Bảng công việc (Tasks)** | Xem dạng Kanban (kéo thả 3 cột) hoặc Danh sách, lọc theo mức ưu tiên, tìm kiếm, thêm/sửa/xóa công việc |
