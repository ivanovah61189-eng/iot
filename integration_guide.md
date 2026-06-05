# IoT Integration Guide — ESP32 (Arduino) & Flutter App Control

This guide provides the complete system details, REST API endpoints, MQTT topic specifications, and sample code needed to integrate your own physical devices (e.g., ESP32 using Arduino) and a mobile controller (e.g., Flutter app) with the custom MQTT Control Center.

---

## 1. System Architecture

```mermaid
graph TD
    subgraph "Clients"
        ESP["ESP32 / Arduino Device"]
        FLUTTER["Flutter Mobile App"]
    end

    subgraph "MQTT Control Center Backend"
        API["Express API Server (Port 3000)"]
        AEDES["Aedes MQTT Broker (TCP 1883 / WS 8080)"]
    end

    FLUTTER -- "1. HTTP Login (Gets Secret Code)" --> API
    FLUTTER -- "2. MQTT Connect (Auth via Secret Code)" --> AEDES
    ESP -- "MQTT Connect (Auth via Secret Code)" --> AEDES
    FLUTTER -- "3. Publishes Commands / Subscribes to Status" --> AEDES
    ESP -- "3. Subscribes to Commands / Publishes Status" --> AEDES
```

---

## 2. Server & Broker Network Details

| Service | Protocol / Format | Dev Address / Port | Credentials Required |
| :--- | :--- | :--- | :--- |
| **Express REST API** | HTTP (JSON) | `http://<server-ip>:3000` | Username & Password (Login) / JWT Bearer Token (API calls) |
| **MQTT Broker (TCP)** | MQTT over TCP | `mqtt://<server-ip>:1883` | **Username:** Account Username<br>**Password:** Account `secret_code` |
| **MQTT Broker (WS)** | MQTT over WebSockets | `ws://<server-ip>:8080` | **Username:** Account Username<br>**Password:** Account `secret_code` |

> [!IMPORTANT]
> When testing with real hardware (like ESP32) or mobile emulators, replace `localhost` or `127.0.0.1` with the **local IP address of your host machine** (e.g., `192.168.1.150`).

---

## 3. IoT Use Cases & Topic Specification

### Use Case 1: The Controlled Smart Device (ESP32 / Arduino)
1. ESP32 connects to local Wi-Fi.
2. ESP32 connects to the MQTT broker on port `1883` using its designated **Username** and **Secret Code**.
3. ESP32 subscribes to control command topics (e.g., `home/bulbs/+/set`).
4. Upon receiving `ON` or `OFF`, it toggles a physical GPIO pin (controlling a relay or LED) and publishes its new state back to the status topic (e.g., `home/bulbs/+/status`).

### Use Case 2: The Controller Client (Flutter App)
1. Users log into their account inside the Flutter app using their username and password via the Express API.
2. The Flutter app receives the user's **Secret Code** in the login response.
3. The Flutter app connects to the MQTT broker using the **Secret Code** as the password (using WebSockets or TCP).
4. The Flutter app subscribes to the status topics (e.g., `home/bulbs/+/status`) to update the UI switch toggles in real-time.
5. Toggling a switch in the Flutter app publishes an `ON` or `OFF` payload to the set topic (e.g., `home/bulbs/+/set`).

---

## 4. MQTT Topic & Message Schema

### Bulb 1
* **Command Topic:** `home/bulbs/1/set`
  * **Payload:** `ON` or `OFF`
* **Status Topic:** `home/bulbs/1/status`
  * **Payload:** `ON` or `OFF` (Should be published with `retain=true` and `QoS=1`)

### Bulb 2
* **Command Topic:** `home/bulbs/2/set`
  * **Payload:** `ON` or `OFF`
* **Status Topic:** `home/bulbs/2/status`
  * **Payload:** `ON` or `OFF` (Should be published with `retain=true` and `QoS=1`)

---

## 5. REST API Specifications (For Flutter Login)

### 1. User Authentication (Login)
* **Endpoint:** `POST /api/auth/login`
* **Headers:** `Content-Type: application/json`
* **Request Body:**
  ```json
  {
    "username": "ivan",
    "password": "yourpassword123"
  }
  ```
* **Success Response (200 OK):**
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "username": "ivan",
      "secret_code": "sc_ab12cd34ef56...", 
      "created_at": "2026-06-05T10:17:40.000Z"
    }
  }
  ```
  *(Save the `secret_code` to connect the Flutter MQTT client!)*

---

## 6. ESP32 Arduino Implementation (using `PubSubClient`)

Use this boilerplate sketch to set up your ESP32. It subscribes to command topics and publishes state confirmations.

```cpp
#include <WiFi.h>
#include <PubSubClient.h>

// Wi-Fi Configuration
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Server Configuration (Replace with your computer's local network IP)
const char* mqtt_server = "192.168.1.100"; 
const int mqtt_port = 1883;

// Credentials (Copy your Secret Code from the Web UI)
const char* mqtt_user = "ivan";
const char* mqtt_pass = "sc_ab12cd34ef56..."; // Your account's Secret Code

// Pins
const int BULB1_PIN = 2; // Onboard LED or Relay 1
const int BULB2_PIN = 4; // Relay 2

WiFiClient espClient;
PubSubClient client(espClient);

void setup_wifi() {
  delay(10);
  Serial.print("Connecting to ");
  Serial.println(ssid);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected");
}

void callback(char* topic, byte* message, unsigned int length) {
  Serial.print("Message arrived on topic: ");
  Serial.print(topic);
  Serial.print(". Message: ");
  String messageTemp;
  
  for (int i = 0; i < length; i++) {
    messageTemp += (char)message[i];
  }
  Serial.println(messageTemp);

  // Switch Control logic
  if (String(topic) == "home/bulbs/1/set") {
    if (messageTemp == "ON") {
      digitalWrite(BULB1_PIN, HIGH);
      client.publish("home/bulbs/1/status", "ON", true);
    } else if (messageTemp == "OFF") {
      digitalWrite(BULB1_PIN, LOW);
      client.publish("home/bulbs/1/status", "OFF", true);
    }
  } 
  else if (String(topic) == "home/bulbs/2/set") {
    if (messageTemp == "ON") {
      digitalWrite(BULB2_PIN, HIGH);
      client.publish("home/bulbs/2/status", "ON", true);
    } else if (messageTemp == "OFF") {
      digitalWrite(BULB2_PIN, LOW);
      client.publish("home/bulbs/2/status", "OFF", true);
    }
  }
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    // Attempt to connect with Username and Secret Code
    if (client.connect("ESP32_BulbDevice", mqtt_user, mqtt_pass)) {
      Serial.println("connected");
      // Resubscribe to commands
      client.subscribe("home/bulbs/1/set");
      client.subscribe("home/bulbs/2/set");
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(BULB1_PIN, OUTPUT);
  pinMode(BULB2_PIN, OUTPUT);
  
  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();
}
```

---

## 7. Flutter App Implementation Guidelines

Use the standard pub.dev package [mqtt_client](https://pub.dev/packages/mqtt_client) in Flutter:

### Establishing WebSocket Connection (Port 8080)
If deploying the Flutter app to web or mobile devices, WebSockets is highly recommended for cross-compatibility:

```dart
import 'package:mqtt_client/mqtt_client.dart';
import 'package:mqtt_client/mqtt_server_client.dart';

final client = MqttServerClient.withPort('192.168.1.100', 'flutter_client', 8080);
client.useWebSocket = true; // Critical for port 8080
client.port = 8080;
client.logging(on: false);

// Setup connection details
final connMessage = MqttConnectMessage()
    .withClientIdentifier('flutter_client')
    .authenticateAs('ivan', 'sc_ab12cd34ef56...') // Username & Secret Code
    .startClean()
    .keepAliveFor(60);
client.connectionMessage = connMessage;

try {
  await client.connect();
  print("Connected successfully!");
} catch (e) {
  print("Connection failed: $e");
}
```

### Publishing a Command
```dart
void publishToggle(int bulbNumber, bool turnOn) {
  final topic = 'home/bulbs/$bulbNumber/set';
  final payload = turnOn ? 'ON' : 'OFF';
  
  final builder = MqttClientPayloadBuilder();
  builder.addString(payload);
  
  client.publishMessage(topic, MqttQos.exactlyOnce, builder.payload!);
}
```

### Listening to Status Changes
```dart
client.updates!.listen((List<MqttReceivedMessage<MqttMessage>> c) {
  final recMess = c[0].payload as MqttPublishMessage;
  final pt = MqttPublishPayload.bytesToStringAsString(recMess.payload.message);
  
  final topic = c[0].topic; // e.g. "home/bulbs/1/status"
  print("Topic: $topic, State: $pt");
  
  // Update your Flutter state widget (setState) here based on 'ON'/'OFF'
});
```
