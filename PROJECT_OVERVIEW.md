# Smart Hospital System — Project Overview & Current Status

## 1. نظرة عامة على المشروع
نظام مستشفى ذكي (**Smart Hospital System**) يجمع بين:
- **Backend (.NET Web API + Entity Framework Core + SQL Server + SignalR + MQTT)**
- **Frontend (React + TypeScript + Vite + Tailwind CSS + Chart.js + SignalR)**
- **IoT & Hardware:**
  - **Medical Vitals Node (`ESP32`):** قياس النبض والأكسجين (`MAX30102`)، حرارة الجسم (`DS18B20`)، وسكر الدم عبر البلوتوث (`Accu-Chek Instant BLE`)، مع الجاهزية لإضافة جهاز ضغط الدم بالبلوتوث لاحقاً.
  - **Smart ICU Room Node (`NodeMCU v3 / ESP8266`):** التحكم في التليفزيون وأجهزة الغرفة بالأشعة تحت الحمراء (`Universal IR TX/RX`)، إضاءة الغرفة ذات الـ 3 مراحل (`5V Relay`)، حرارة ورطوبة الغرفة (`DHT11`)، وكشف الدخان مع إنذار صوتي (`MQ Sensor + Buzzer`).
  - **RFID Attendance (`ESP32 + MFRC522`)**
- **AI / Computer Vision (`VisionPark_AI`)**

---

## 2. مكونات المشروع والملفات الأساسية

### أ. الـ Backend (`backend/SmartHospital`)
- **الحل والمشروع:** `backend/SmartHospital/SmartHospital.sln` و `src/SmartHospital.Api`
- **Controllers:**
  - `AuthController.cs` — المصادقة وتسجيل الدخول/التسجيل (JWT).
  - `AdminController.cs` — إدارة النظام.
  - `MedicalController.cs` — العمليات الطبية والمرضى والروشتات.
  - `SecurityController.cs` — الأمان والحضور والجراج الذكي.
  - `SmartRoomController.cs` — التحكم في الغرفة الذكية (التليفزيون، نسخ وإرسال إشارات ريموت الأجهزة، الإضاءة الـ 3 مراحل، وإنذار الدخان).
  - `IotController.cs` — نقاط نهاية أجهزة الـ IoT.
- **Real-time & Background Services:**
  - `Hubs/VitalsHub.cs`, `Hubs/SmartRoomHub.cs`, و `Hubs/SecurityHub.cs` (SignalR).
  - `Services/Background/MqttVitalsBackgroundService.cs` — استقبال العلامات الحيوية من `hospital/+/vitals` وحفظها بـ Smart Throttling.
  - `Services/Background/MqttSmartRoomService.cs` — استقبال قراءات مناخ وأمان الغرفة (`hospital/room/+/telemetry`) وإشارات الريموت الملتقطة (`hospital/room/+/ir/captured`) وإرسال الأوامر إلى `hospital/room/{roomId}/command`.

### ب. الـ Frontend (`frontend/`)
- **التقنيات:** React 19, TypeScript, Vite, Tailwind CSS, `@microsoft/signalr`, `chart.js`, `axios`, `react-router-dom`.
- **أبرز الصفحات والـ Hooks:**
  - `src/pages/tablet/PatientSmartRoomTablet.tsx` — شاشة التابلت الموحدة للمريض بنظام **Tabs** احترافي وتصميم طبي فاتح:
    - **Healthcare Vitals Tab:** عرض النبض، الأكسجين، حرارة الجسم، والسكر لحظياً.
    - **Smart Room Controls Tab:** مناخ الغرفة، أمان الدخان، إضاءة الغرفة الـ 3 مراحل، ريموت التليفزيون، ونظام نسخ وحفظ أي ريموت خارجي في خطوتين بدون تعقيدات تقنية.
  - `src/pages/medical/VitalsDashboard.tsx` — لوحة المتابعة المركزية للأطباء والتمريض.
  - `src/hooks/useVitals.ts` و `src/hooks/useSmartRoom.ts`.

### ج. أكواد الهاردوير والـ IoT
- **وحدة العلامات الحيوية (`ESP32`):** `esp32_medical_vitals_mqtt/esp32_medical_vitals_mqtt.ino` (بعد إزالة حساس الـ ECG بالكامل).
- **وحدة الغرفة الذكية (`NodeMCU v3 / ESP8266`):**
  - الكود: `esp8266_smart_room_mqtt/esp8266_smart_room_mqtt.ino` (إرسال IR منفرد نظيف، تبديل إضاءة اللمبة الـ 3 مراحل، وحماية تسخين حساس الدخان مع إنذار عند `>= 90%`).
  - دليل التوصيل والبنات: `esp8266_smart_room_mqtt/SMART_ROOM_HARDWARE_GUIDE.md`.
- **الحضور بـ RFID:** `esp32_rfid_attendance/`

---

## 3. آخر ما تم إنجازه والوضع الحالي
1. إزالة حساس الـ ECG بالكامل من كود الـ ESP32 والـ Backend والـ Frontend، وتحديث تصميم شاشة التابلت وشاشة العلامات الحيوية بثيم طبي فاتح ومتناسق.
2. بناء وتشغيل وتجربة منظومة **Smart Room** كاملة على الهاردوير الحقيقي (`NodeMCU v3 ESP8266`) والـ Backend والـ Frontend.
3. المرحلة القادمة بعد الاستراحة: استكمال التعديلات الإضافية ودمج جهاز قياس ضغط الدم الديجيتال عبر البلوتوث (BLE) عند توفره.
