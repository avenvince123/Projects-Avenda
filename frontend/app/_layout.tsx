import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useConversationStore } from "../store/conversationStore";

export default function RootLayout() {
  const loadHistory = useConversationStore((s) => s.loadHistory);

  // Load saved conversations from AsyncStorage on app start
  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#0F172A" },
          headerTintColor: "#F9FAFB",
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: "#0F172A" },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="conversation/[id]"
          options={{ title: "Conversation", presentation: "modal" }}
        />
      </Stack>
    </GestureHandlerRootView>
  );
}
