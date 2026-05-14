import React from "react";
import { View, Text, StyleSheet } from "react-native";

export function ConnectionBadge({ connected }: { connected: boolean }) {
  return (
    <View style={[styles.badge, connected ? styles.connected : styles.disconnected]}>
      <View style={[styles.dot, connected ? styles.dotConnected : styles.dotDisconnected]} />
      <Text style={styles.label}>{connected ? "Live" : "Offline"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 5,
  },
  connected: { backgroundColor: "#052E16" },
  disconnected: { backgroundColor: "#450A0A" },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  dotConnected: { backgroundColor: "#22C55E" },
  dotDisconnected: { backgroundColor: "#EF4444" },
  label: { color: "#D1D5DB", fontSize: 12, fontWeight: "600" },
});
