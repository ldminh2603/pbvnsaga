# Oracle Banking Saga 5.1.4 — trạng thái khôi phục source và cách chạy

## 1. Mục tiêu và phạm vi

Thư mục này là Maven project được dựng từ WAR đã extract tại `..\\WEB-INF`.
Mục tiêu hiện tại là chạy được Saga bằng Maven, đồng thời có thể dần thay thế
class gốc bằng các class được compile từ Java source decompile.

Không có file runtime gốc nào bị sửa:

- Không sửa `.class` trong `..\\WEB-INF\\classes\\oracle\\fsgbu`.
- Không sửa JAR trong `..\\WEB-INF\\lib`.
- Không sửa `..\\WEB-INF\\classes\\logback.xml`.

## 2. Trạng thái decompile

| Hạng mục | Trạng thái |
| --- | --- |
| Class Saga trong `WEB-INF/classes/oracle/fsgbu` | 147 `.class` |
| Source Saga decompile | 136 `.java` trong `decompiled-src/oracle/fsgbu` |
| Chênh lệch | 11 inner/anonymous class (`$...class`), đã nằm trong source class cha, không cần `.java` riêng |
| Thư viện | 66 JAR trong `WEB-INF/lib`; được giữ nguyên để bảo toàn hành vi runtime |

Các inner class là: `FileProcessor$1`, `HttpCallParameters$1`,
`HttpCallParameters$Builder`, `KafkaPublish$1`, `KafkaPublish$APPCallback`,
`SMTPProcessor$1`, `ApplicationUtil$1`, `ApplicationUtil$2`,
`ApplicationUtil$3`, `HealthCheckUtil$1`, và
`ListenerUtil$CustomExceptionListener`.

Lưu ý: decompile tạo source để đọc/debug, không đảm bảo source compile lại 100%.
Khi thử compile toàn bộ source Saga, CFR còn tạo khoảng 49 lỗi kiểu generic,
biến local và inner class.

## 3. Kiến trúc Maven hiện tại (hybrid)

Để chạy được ngay mà không thay đổi WAR gốc:

```text
src/main/java/oracle/fsgbu/app/OracleBankingSaga.java
    -> Maven compile thành target/classes/.../OracleBankingSaga.class

lib/saga-original-application-classes.jar
    -> JAR tạo từ WEB-INF/classes; cung cấp các class Saga còn lại

../WEB-INF/lib/*.jar
    -> JAR dependency gốc (Oracle, AQ, JMS, MQ, Kafka, Spring...)
```

`target/classes` đứng trước JAR gốc trên classpath, vì vậy class nào được
compile từ `src/main/java` sẽ ghi đè class cùng tên trong JAR gốc.

`lib/saga-original-application-classes.jar` chỉ chứa class `oracle/fsgbu`,
không chứa YAML/properties runtime. Repository private cũng chứa 5 JAR
Oracle/WebLogic cần cho Maven. Vì thế sau khi clone có thể chạy Maven trực tiếp.
`build-original-classes-jar.ps1` dùng để tạo lại JAR class khi cần.

Hiện chỉ `OracleBankingSaga.java` được Maven compile. Toàn bộ source decompile
được lưu tại `decompiled-src` để không bị Maven tự compile tất cả.

## 4. Các hotfix đã thực hiện

### Maven project

- Tạo `pom.xml` từ POM gốc trong WAR.
- Thêm 5 JAR Oracle/WebLogic local bằng `systemPath`, vì các artifact này không
  có trên Maven Central: `ojdbc8`, `aqapi`, `wlthint3client`, `jmscommon`, `ucp`.
- Tạo `lib/saga-original-classes.jar` từ `WEB-INF/classes` để Maven có classpath
  đầy đủ trong chế độ hybrid.
- Chỉ cấu hình Maven compiler compile `OracleBankingSaga.java`.

### Oracle AQ / WebLogic dependency: không bị thiếu trong WAR

Khi Maven compile lần đầu, Maven Central báo không tìm thấy một số dependency.
Điều đó **không có nghĩa WAR thiếu file**. Đây là các thư viện Oracle/WebLogic
bản quyền, không được public trên Maven Central. Các JAR thật đã có sẵn trong
`..\\WEB-INF\\lib` và `pom.xml` trỏ local tới chúng:

| JAR | Vai trò |
| --- | --- |
| `ojdbc8-19.3.0.jar` | Oracle JDBC Driver: kết nối Java tới Oracle Database |
| `ucp-19.3.0.jar` | Oracle Universal Connection Pool: quản lý pool kết nối DB |
| `aqapi-19.3.0.jar` | Oracle Advanced Queuing (AQ): gửi/nhận message queue nằm trong Oracle Database |
| `jmscommon-8.0.jar` | API dùng chung cho Oracle JMS/messaging |
| `wlthint3client-14.1.1.jar` | WebLogic Thin Client: client kết nối remote WebLogic qua JNDI/T3 để dùng JMS |

AQ là hàng đợi message được lưu/điều phối trong Oracle Database. WebLogic là
application server của Oracle; thin client chỉ là client kết nối tới WebLogic
ở môi trường khác, không phải WebLogic server đang chạy trên máy local.

Vì vậy lỗi `Unknown host specified` của AQ/JMS listener nghĩa là config đang
trỏ tới hostname DB/WebLogic nội bộ không resolve được trên máy local. Nó không
liên quan việc thiếu JAR hay Maven build.

### Source decompile đã chỉnh (chưa đưa vào runtime hybrid)

Hai lỗi cú pháp rõ ràng của CFR đã được sửa trong `decompiled-src`:

- `handler/TransportHandler.java`: phục hồi biến chọn mode trong `switch`.
- `transport/smtp/SMTPProcessor.java`: phục hồi biến `DataSource` trả về trong
  `getAttachement`.

Các chỉnh sửa này chỉ là bước chuẩn bị để compile dần từng class, chưa thay đổi
class runtime vì hai file đó chưa nằm trong `src/main/java`.

### YAML chạy local

File cấu hình hiện dùng:

```text
config\\application-with-endpoints-and-log.yaml
```

Các điều chỉnh phục vụ chạy local:

- Chuyển các key endpoint cũ `targetEndPoint` sang `targetEndPoints` theo schema
  WAR 5.1.4.
- Bổ sung các field Jasypt runtime yêu cầu.
- Thay đường dẫn Kafka properties cũ theo môi trường local.
- Bật cả log console và log file.
- Log path: `C:\\Users\\leduc\\Desktop\\SAGANEW\\log`.
- Tên log app: `oracle-banking-saga-v5-1-4`.
- Basic Auth local cho UI: username/password `saga` / `saga`.

Không đưa credential kết nối hệ thống nội bộ vào tài liệu này.

## 5. Cách chạy bằng Maven

Mở PowerShell:

```powershell
cd C:\Users\leduc\Desktop\SAGANEW\saga-extracted\maven-source-project

mvn spring-boot:run "-Dspring-boot.run.arguments=--spring.config.location=C:\Users\leduc\Desktop\SAGANEW\saga-extracted\maven-source-project\config\application-with-endpoints-and-log.yaml"
```

Sau khi startup, truy cập:

```text
http://localhost:8082/config.html
```

Basic Auth local:

```text
Username: saga
Password: saga
```

Để dừng: nhấn `Ctrl + C` trong PowerShell.

### Chạy Maven kèm Java debugger (cổng 5005)

```powershell
mvn spring-boot:run "-Dspring-boot.run.jvmArguments=-agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=*:5005" "-Dspring-boot.run.arguments=--spring.config.location=C:\Users\leduc\Desktop\SAGANEW\saga-extracted\maven-source-project\config\application-with-endpoints-and-log.yaml"
```

Sau đó attach debugger Java vào `localhost:5005`.

## 6. Các lỗi runtime vẫn có thể thấy

Một số endpoint/listener dùng Oracle AQ, JMS, MQ hoặc host nội bộ của môi trường
cũ. Trên máy local, log có thể hiện:

```text
IO Error: Unknown host specified
Retrying after 1000 ms
```

Đây là listener đang retry do không truy cập được DNS/VPN/database nội bộ, không
phải Maven compile hay lỗi khởi động web UI.

## 7. Cách compile thêm một class Java từ source

1. Copy class cần sửa từ `decompiled-src/oracle/fsgbu/...` sang đúng đường dẫn
   trong `src/main/java/oracle/fsgbu/...`.
2. Sửa các lỗi decompile của class đó nếu Maven báo lỗi.
3. Thêm đường dẫn class vào `<includes>` của `maven-compiler-plugin` trong
   `pom.xml`.
4. Chạy lại lệnh Maven ở phần 5.

Class mới compile trong `target/classes` sẽ được ưu tiên hơn class cùng tên ở
`lib/saga-original-classes.jar`.
