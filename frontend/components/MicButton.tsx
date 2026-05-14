import React, { useEffect, useRef } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  Animated,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import type { RecordingState } from "../types";

interface MicButtonProps {
  state: RecordingState;
  onPressIn: () => void;
  onPressOut: () => void;
  size?: number;
  color?: string;        // accent colour
  disabled?: boolean;
}

export function MicButton({
  state,
  onPressIn,
  onPressOut,
  size = 80,
  color = "#6366F1",
  disabled = false,
}: MicButtonProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation while recording
  useEffect(() => {
    if (state === "recording") {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.4, duration: 700, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [state, pulseAnim]);

  const handlePressIn = () => {
    if (disabled || state === "processing") return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.spring(scaleAnim, { toValue: 0.92, useNativeDriver: true }).start();
    onPressIn();
  };

  const handlePressOut = () => {
    if (disabled || state === "processing") return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
    onPressOut();
  };

  const isRecording = state === "recording";
  const isProcessing = state === "processing";

  const bgColor = isRecording ? "#EF4444" : disabled ? "#374151" : color;
  const ringColor = isRecording ? "#FCA5A5" : color + "40"; // 25% opacity

  return (
    <View style={styles.container}>
      {/* Outer pulse ring — only visible while recording */}
      {isRecording && (
        <Animated.View
          style={[
            styles.pulseRing,
            {
              width: size * 1.6,
              height: size * 1.6,
              borderRadius: (size * 1.6) / 2,
              borderColor: ringColor,
              transform: [{ scale: pulseAnim }],
              opacity: pulseAnim.interpolate({
                inputRange: [1, 1.4],
                outputRange: [0.6, 0],
              }),
            },
          ]}
        />
      )}

      {/* Inner ring */}
      <Animated.View
        style={[
          styles.ring,
          {
            width: size + 16,
            height: size + 16,
            borderRadius: (size + 16) / 2,
            borderColor: bgColor + "60",
            transform: [{ scale: scaleAnim }],
          },
        ]}
      />

      {/* Main button */}
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Pressable
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={[
            styles.button,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: bgColor,
              opacity: disabled ? 0.5 : 1,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={isRecording ? "Stop recording" : "Hold to speak"}
          accessibilityState={{ disabled }}
        >
          {isProcessing ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Ionicons
              name={isRecording ? "stop" : "mic"}
              size={size * 0.38}
              color="#fff"
            />
          )}
        </Pressable>
      </Animated.View>

      {/* Tap hint label */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  pulseRing: {
    position: "absolute",
    borderWidth: 2,
  },
  ring: {
    position: "absolute",
    borderWidth: 2,
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
