### StepCount – Research Study POC

A React Native / Expo app for a research study that tracks steps and physical activity, collects survey and symptom data, and integrates with HealthKit / Health Connect and Bluetooth wearables.

---

## Features

- **Authentication**
  - Simple `AuthScreen` gate before entering the study dashboard.

- **Dashboard (Home)**
  - Shows current study details, dates, and progress.
  - Displays completed and upcoming tasks.
  - Supports **activity sessions** (start/stop), reading:
    - Steps and distance from Apple HealthKit (iOS) or Health Connect (Android).
    - Simulated heart rate data for sessions.
  - **Join a Study**:
    - Button on Home opens a modal to enter a study code.
    - Code `STUD1` creates and selects a new active study (“STUD1 Extension Study”).
    - Any other code shows: “No studies found with this code.”

- **Tasks**
  - `Task` types: `physical_activity`, `survey`, `lab`, `symptom`, `medication`, `other`.
  - Statuses: `pending`, `in_progress`, `completed`, `overdue`.
  - Mock tasks defined in `data/mockData.ts`.

- **Surveys / Labs / Symptoms**
  - **Surveys**: list of survey tasks with a `SurveyForm` to complete them.
  - **Labs**: list of lab tasks; view due/completed status.
  - **Symptoms**: list of symptom tracking tasks.

- **Health data integrations**
  - **iOS**: Apple HealthKit (`react-native-health`).
  - **Android**: Health Connect (`expo-health-connect`, `react-native-health-connect`).
  - Reads steps and distance for activity sessions.
  - Proper Health permissions declared in `app.json` / AndroidManifest.

- **Bluetooth / Wearables**
  - BLE integration via `react-native-ble-manager` and `useBLEDevices` hook.
  - Android and iOS Bluetooth permissions are configured in `app.json`.

- **Local Notifications for Due Tasks**
  - Uses `expo-notifications`.
  - On startup, the app:
    - Requests notification permissions.
    - Schedules a local notification for each `pending`/`in_progress` task with a future `dueDate`.
  - Trigger type: time-interval based, so notifications fire at the appropriate time.

- **Deep linking from notifications**
  - Notifications include `data: { taskId }`.
  - When the user taps the notification:
    - The app reads `taskId` and looks up the task.
    - Routes to the corresponding tab:
      - `physical_activity` → Home (`Dashboard`, opens `ActivitySessionScreen` for that task).
      - `survey` → `Surveys` (opens the matching `SurveyForm`).
      - `lab` → `Labs`.
      - `symptom` → `Symptoms`.
      - Others → Home.

- **5‑minute test tasks**
  - A generic test task (`task-test-5min`) with `type: "other"`.
  - The `30-Minute Walking Activity` (`task-009`, `physical_activity`) also has a `dueDate` set to **5 minutes from app start**.
  - Both are used to verify notification scheduling and deep linking.

---

## Tech Stack

- **Runtime**: React Native (0.81), Expo SDK 54
- **Language**: TypeScript
- **State & Context**: Custom `StudyContext` with React Context
- **Health**
  - iOS: `react-native-health`
  - Android: `expo-health-connect`, `react-native-health-connect`
- **Notifications**: `expo-notifications`
- **BLE**: `react-native-ble-manager`

---

## Getting Started

### Prerequisites

- Node.js 20+
- `npm` or `yarn`
- Xcode (for iOS) and/or Android Studio + Android SDK (for Android)
- A physical device is recommended for Health / BLE / notifications.

### Install dependencies

From the project root:

```bash
npm install
# or
yarn install
```

### Configure native code (required for health, BLE, notifications)

Because this app uses native modules, you must (re)generate native projects:

```bash
npx expo prebuild --clean
```

Then build and install:

```bash
# Android
npx expo run:android

# iOS
npx expo run:ios
```

This will:

- Generate `android/` and `ios/` folders (if not present).
- Apply `app.json` config (permissions, plugins) into native manifests / Info.plist.
- Build and install a development client on your device.

---

## Running the App

1. Make sure Metro is running (usually started by `npx expo run:*`).
2. On first launch:
   - Log in via the `AuthScreen` (simple in-app auth).
   - You’ll land on the **Dashboard**.

---

## Testing Key Flows

### 1. Notifications and deep linking

1. Install and open the development build on a real device.
2. Grant notification permissions when prompted.
3. Wait ~5 minutes after app start:
   - You should receive a notification for:
     - **Test Notification Task** (`task-test-5min`).
     - **30-Minute Walking Activity** (`task-009`).
4. Tap the notification:
   - For **Test Notification Task**:
     - App opens (Home by default; type `other`).
   - For **30-Minute Walking Activity**:
     - App routes to **Home** and opens the **Activity Session** modal for that task.

### 2. Join study by code

1. On the **Dashboard**, tap **“Join a Study”**.
2. Enter `STUD1` and tap **Join**:
   - A new active study `STUD1 Extension Study` is created.
   - It is added to `participant.studies`.
   - It becomes the current / selected study and appears in the study selector and details.
3. Try any other code (e.g. `ABC123`):
   - You’ll see: **“No studies found with this code.”**

### 3. Health data

- **iOS**
  - Ensure Apple Health permissions allow the app to read steps and distance.
  - Start and stop an activity session; the analysis view should show steps, distance (km), and duration.
- **Android**
  - Ensure Health Connect is installed and the app has granted read permissions.
  - Start and stop an activity session; logs will show Health Connect queries and results (steps/distance).

### 4. Bluetooth / wearable

- Ensure the app has Bluetooth permissions:
  - Android: BLE + location permissions are requested.
  - iOS: Bluetooth usage description shown when first requested.
- Use the BLE UI (driven by `useBLEDevices`) to scan for and connect to supported devices.

---

## Configuration Highlights

- **`app.json`**
  - `expo-notifications` plugin.
  - Health permissions (Android): `android.permission.health.*`.
  - Bluetooth permissions (Android): `BLUETOOTH`, `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`, `ACCESS_FINE_LOCATION`.
  - iOS InfoPlist: `NSBluetoothAlwaysUsageDescription`.

- **`contexts/StudyContext.tsx`**
  - Provides:
    - `participant`, `currentStudy`, `selectedStudy`
    - `activeStudies`, `completedStudies`, `tasks`
    - Helpers: `getTasksByStatus`, `getTasksByType`, `getTasksForStudy`, `getTasksRequiringWearable`, `updateTaskStatus`
    - `joinStudyByCode(code)` for the join-study flow.

- **`hooks/useTaskNotifications.ts`**
  - Requests notification permission.
  - Schedules time-interval notifications based on `dueDate`.
  - Includes `taskId` in notification `data` to support deep linking.

- **`App.tsx`**
  - Wraps the app in `StudyProvider`.
  - Sets up notification response listeners to:
    - Read `taskId` from `NotificationResponse`.
    - Route to correct tab and pass `initialTaskId` to screens.

---

## Notes / Limitations

- The backend is mocked:
  - Participant, studies, and tasks are loaded from `data/mockData.ts`.
  - Joining a study only affects local state; no real network calls.
- Health data availability depends on actual device data and platform configuration.
- Notifications require a dev build; behavior in Expo Go differs (especially remote push, but this app uses local notifications).

---

## License

This project is intended as an internal POC; choose and add a license here if you plan to distribute it.

