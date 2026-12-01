# HTTP endpoint proxy: cấu hình và xử lý response nén

Tài liệu này áp dụng khi một HTTP listener của SAGA nhận request từ browser hoặc
Postman, sau đó gọi một HTTP endpoint khác qua `targetEndPoints`.

## Luồng xử lý

```text
Client -> GET /http/<route> -> HTTPListener -> endpoint listener
       -> targetEndPoints -> HTTP endpoint đích -> response về client
```

`HTTPListener` có prefix cố định là `/http`. Vì vậy đường dẫn trong YAML của
endpoint listener phải bắt đầu bằng `/http`.

Ví dụ:

```yaml
transports:
  endPoints:
    - endPointName: "httpget"
      transport: "http"
      httpEndPoint:
        endPointURL: "https://jsonplaceholder.typicode.com/posts/1"
        httpMethod: "GET"

    - endPointName: "httpex"
      transport: "http"
      httpEndPoint:
        endPointURL: "/http/httpgettest"
        httpMethod: "GET"
      targetEndPoints:
        - endPointName: "httpget"

listeners:
  endPointNames:
    - endPointName: "httpex"
```

Với cấu hình trên, client gọi:

```text
http://localhost:8082/http/httpgettest
```

Không đổi `endPointURL` thành `/httpgettest`, vì Spring chỉ đăng ký listener
dưới prefix `/http`; request đó sẽ trả `404`.

## Lỗi chỉ xảy ra trên Chrome

Browser thường gửi header như:

```text
Accept-Encoding: gzip, deflate, br, zstd
```

Nếu SAGA chuyển tiếp header này, API đích có thể trả body nén bằng `br` hoặc
`zstd`. HTTP client hiện có của SAGA xử lý response theo `String`, vì vậy body
nén có thể bị biến thành ký tự lỗi. Postman thường không gửi cùng header nén,
nên vẫn hiển thị đúng JSON.

## Thay đổi bắt buộc trong `HTTPListener`

File: `src/main/java/oracle/fsgbu/listeners/http/HTTPListener.java`

Trước khi `EventHandler` gọi endpoint đích, loại header `Accept-Encoding`:

```java
removeHeaderIgnoreCase(headers, "Accept-Encoding");
```

Helper dùng so sánh không phân biệt hoa thường:

```java
private void removeHeaderIgnoreCase(Map<String, String> headers, String headerName) {
    headers.keySet().removeIf(key -> key.equalsIgnoreCase(headerName));
}
```

API đích sau đó trả payload JSON không nén; SAGA có thể trả nguyên nội dung đó
cho browser.

## Header response không được chuyển tiếp

Khi SAGA tạo response mới bằng Spring/Tomcat, không được copy các header mô tả
cách truyền hay cách mã hoá body của response gốc. `HTTPListener` lọc:

```text
Connection
Keep-Alive
Proxy-Authenticate
Proxy-Authorization
TE
Trailer
Transfer-Encoding
Upgrade
Content-Length
Content-Encoding
```

Tomcat tự tạo `Content-Length` hoặc `Transfer-Encoding` phù hợp với body cuối
cùng. Đặc biệt phải bỏ `Content-Encoding`: nếu body đã được giải nén nhưng
header vẫn là `gzip`, `br` hoặc `zstd`, Chrome sẽ cố giải nén lần nữa và báo
`ERR_CONTENT_DECODING_FAILED`.

## Header được chuyển tiếp

Ngoài các header bị lọc, SAGA giữ các header request còn lại. `HttpProcessor`
cũng bỏ `Content-Length` và các header bắt đầu bằng `JMS_Oracle` hoặc `JMSX`.
Header cấu hình trong YAML của endpoint được thêm vào request đi ra.

Với API có thông tin nhạy cảm, nên chỉ cho phép rõ ràng các header cần thiết,
ví dụ `Authorization`, `Accept`, `Content-Type` và các header nghiệp vụ `X-*`.

## Kiểm tra sau khi thay đổi

Khởi động lại SAGA rồi kiểm tra response với header giống Chrome:

```powershell
curl.exe -sS -H "Accept-Encoding: gzip, deflate, br, zstd" -D - `
  http://localhost:8082/http/httpgettest
```

Response thành công phải có JSON dễ đọc và không có `Content-Encoding`. Nếu
route cấu hình khác `/http/httpgettest`, thay URL trong lệnh bằng đúng
`httpEndPoint.endPointURL` của endpoint listener.
