"""
MQTT 2-Bulb Emulator & Controller CLI
=====================================
A unified terminal CLI displaying 2 light bulbs.
Connects to the built-in broker using your username and secret code as credentials.

Topics:
  home/bulbs/1/set    <- Listens for commands ('ON' / 'OFF') to toggle Bulb 1
  home/bulbs/2/set    <- Listens for commands ('ON' / 'OFF') to toggle Bulb 2
  home/bulbs/1/status -> Publishes state updates ('ON' / 'OFF')
  home/bulbs/2/status -> Publishes state updates ('ON' / 'OFF')
"""

import os
import sys
import json
import time
import threading
from datetime import datetime

try:
    import paho.mqtt.client as mqtt
except ImportError:
    print("╔══════════════════════════════════════════════╗")
    print("║  paho-mqtt not installed. Run:               ║")
    print("║  pip install paho-mqtt                        ║")
    print("╚══════════════════════════════════════════════╝")
    sys.exit(1)


# ─── Color Support ───────────────────────────────────────────────────────────
class C:
    GOLD = "\033[93m"     # Bulb ON
    GREY = "\033[90m"     # Bulb OFF
    CYAN = "\033[96m"     # Accents
    GREEN = "\033[92m"    # Success
    RED = "\033[91m"      # Errors
    BOLD = "\033[1m"
    DIM = "\033[2m"
    RESET = "\033[0m"


class BulbSystem:
    def __init__(self, host, username, secret_code):
        self.host = host
        self.username = username
        self.secret_code = secret_code
        self.running = True
        
        # Bulb states: True = ON, False = OFF
        self.states = {
            1: False,
            2: False
        }
        
        # Determine paho-mqtt API version (v1 vs v2 compatibility)
        try:
            self.client = mqtt.Client(
                callback_api_version=mqtt.CallbackAPIVersion.VERSION2,
                client_id=f"cli_bulbs_{username}"
            )
        except AttributeError:
            self.client = mqtt.Client(
                client_id=f"cli_bulbs_{username}"
            )
            
        self.client.username_pw_set(username, secret_code)
        
        # Connect callbacks
        self.client.on_connect = self.on_connect
        self.client.on_message = self.on_message
        self.client.on_disconnect = self.on_disconnect

    def on_connect(self, client, userdata, flags, rc, properties=None):
        # rc/reason code 0 indicates success
        code = rc if isinstance(rc, int) else getattr(rc, "value", -1)
        if code == 0:
            # Subscribe to command topics
            self.client.subscribe("home/bulbs/1/set", qos=1)
            self.client.subscribe("home/bulbs/2/set", qos=1)
            
            # Publish initial status
            self.publish_status(1)
            self.publish_status(2)
            
            # Redraw initial screen
            self.draw_ui()
        else:
            print(f"\n{C.RED}Connection failed with reason code: {code}. Check your Secret Code!{C.RESET}")
            self.running = False

    def on_disconnect(self, client, userdata, flags, rc, properties=None):
        pass

    def on_message(self, client, userdata, msg):
        topic = msg.topic
        payload = msg.payload.decode().strip().upper()
        
        if payload not in ("ON", "OFF"):
            return
            
        target_state = (payload == "ON")
        
        if topic == "home/bulbs/1/set":
            if self.states[1] != target_state:
                self.states[1] = target_state
                self.publish_status(1)
                self.draw_ui()
        elif topic == "home/bulbs/2/set":
            if self.states[2] != target_state:
                self.states[2] = target_state
                self.publish_status(2)
                self.draw_ui()

    def publish_status(self, bulb_num):
        status_topic = f"home/bulbs/{bulb_num}/status"
        status_payload = "ON" if self.states[bulb_num] else "OFF"
        self.client.publish(status_topic, status_payload, qos=1, retain=True)

    def toggle_bulb(self, bulb_num):
        # Publish command to the set topic - control is routed through the broker!
        set_topic = f"home/bulbs/{bulb_num}/set"
        command = "OFF" if self.states[bulb_num] else "ON"
        self.client.publish(set_topic, command, qos=1)

    def draw_ui(self):
        # Clear screen
        os.system('cls' if os.name == 'nt' else 'clear')
        
        b1 = self.states[1]
        b2 = self.states[2]
        
        # Color definitions for drawing
        color1 = C.GOLD if b1 else C.GREY
        color2 = C.GOLD if b2 else C.GREY
        
        label1 = f"{C.GOLD}{C.BOLD} ON {C.RESET}" if b1 else f"{C.GREY}OFF{C.RESET}"
        label2 = f"{C.GOLD}{C.BOLD} ON {C.RESET}" if b2 else f"{C.GREY}OFF{C.RESET}"
        
        glow1_top = f"{C.GOLD}  * * *  {C.RESET}" if b1 else "         "
        glow1_mid = f"{C.GOLD}*       *{C.RESET}" if b1 else "         "
        glow2_top = f"{C.GOLD}  * * *  {C.RESET}" if b2 else "         "
        glow2_mid = f"{C.GOLD}*       *{C.RESET}" if b2 else "         "

        print(f"""{C.CYAN}┌────────────────────────────────────────────────────────┐{C.RESET}
│             {C.BOLD}MQTT 2-BULB CONTROLLER & EMULATOR{C.RESET}          │
{C.CYAN}├────────────────────────────────────────────────────────┤{C.RESET}
│                                                        │
│     Bulb 1 (home/bulbs/1)      Bulb 2 (home/bulbs/2)   │
│   {glow1_top}              {glow2_top}  │
│   {glow1_mid}              {glow2_mid}  │
│            {color1},---.{C.RESET}                      {color2},---.{C.RESET}            │
│           {color1}/  *  \\{C.RESET}                    {color2}/     \\{C.RESET}           │
│          {color1}|  (o)  |{C.RESET}                  {color2}|  ( )  |{C.RESET}          │
│           {color1}\\  |  /{C.RESET}                    {color2}\\     /{C.RESET}           │
│            {color1}`---'{C.RESET}                      {color2}`---'{C.RESET}            │
│           [  {label1}  ]                   [  {label2}  ]          │
│                                                        │
{C.CYAN}├────────────────────────────────────────────────────────┤{C.RESET}
│ Host: {C.BOLD}{self.host:<12}{C.RESET} | Username: {C.BOLD}{self.username:<15}{C.RESET} │
{C.CYAN}├────────────────────────────────────────────────────────┤{C.RESET}
│ Commands:                                              │
│   {C.GREEN}1{C.RESET} - Toggle Bulb 1 (publish to home/bulbs/1/set)       │
│   {C.GREEN}2{C.RESET} - Toggle Bulb 2 (publish to home/bulbs/2/set)       │
│   {C.GREEN}q{C.RESET} - Quit                                             │
{C.CYAN}└────────────────────────────────────────────────────────┘{C.RESET}""")
        print(f"\nEnter command ({C.GREEN}1{C.RESET}, {C.GREEN}2{C.RESET}, {C.GREEN}q{C.RESET}): ", end="")
        sys.stdout.flush()

    def start(self):
        try:
            self.client.connect(self.host, 1883, keepalive=60)
        except Exception as e:
            print(f"\n{C.RED}Failed to connect to broker at {self.host}:1883.{C.RESET}")
            print(f"{C.RED}Error: {e}{C.RESET}")
            return False
            
        self.client.loop_start()
        return True

    def stop(self):
        self.running = False
        self.client.loop_stop()
        self.client.disconnect()


def main():
    # Setup Windows ANSI support if needed
    if os.name == 'nt':
        os.system('')

    print(f"{C.CYAN}{C.BOLD}=== MQTT 2-Bulb Emulator & Setup ==={C.RESET}\n")
    host = input(f"Enter Broker Host [{C.DIM}localhost{C.RESET}]: ").strip()
    if not host:
        host = "localhost"
        
    username = input("Enter Username: ").strip()
    if not username:
        print(f"{C.RED}Username cannot be empty!{C.RESET}")
        return

    secret_code = input("Enter Secret Code (Password): ").strip()
    if not secret_code:
        print(f"{C.RED}Secret Code cannot be empty!{C.RESET}")
        return

    print(f"\nConnecting to mqtt://{host}:1883 as {username}...")
    system = BulbSystem(host, username, secret_code)
    
    if not system.start():
        return

    # Wait for connect success or failure
    time.sleep(1.0)
    
    while system.running:
        try:
            cmd = input().strip().lower()
        except (KeyboardInterrupt, EOFError):
            break

        if not system.running:
            break

        if cmd == "1":
            system.toggle_bulb(1)
        elif cmd == "2":
            system.toggle_bulb(2)
        elif cmd == "q":
            break
        else:
            # Re-draw the screen to keep it clean if user typed junk
            system.draw_ui()

    print(f"\n{C.DIM}Disconnecting and shutting down...{C.RESET}")
    system.stop()
    print(f"{C.GREEN}✓ Disconnected. Goodbye!{C.RESET}\n")


if __name__ == "__main__":
    main()
