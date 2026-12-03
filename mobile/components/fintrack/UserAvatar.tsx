import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import type { User } from "@supabase/supabase-js";
import { useApp } from "@/contexts/AppContext";

interface UserAvatarProps {
  user: User | null;
  size?: number;
}

/**
 * Renders the user's profile photo (uploaded or Google/OAuth),
 * falling back cleanly to their initial if unavailable or offline.
 */
export function UserAvatar({ user, size = 38 }: UserAvatarProps) {
  const { palette, isDark } = useApp();
  const [imgFailed, setImgFailed] = useState(false);

  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const photoUrl =
    (typeof meta.avatar_url === "string" && meta.avatar_url.trim()) ||
    (typeof meta.picture === "string" && meta.picture.trim()) ||
    null;

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const initial = (
    (typeof meta.full_name === "string" ? meta.full_name.trim()[0] : undefined) ||
    user?.email?.trim()?.[0] ||
    "F"
  ).toUpperCase();

  const radius = size / 2;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: isDark ? "rgba(59, 130, 246, 0.14)" : "rgba(37, 99, 235, 0.10)",
          borderColor: isDark ? "rgba(96, 165, 250, 0.38)" : "rgba(37, 99, 235, 0.28)",
        },
      ]}
    >
      {photoUrl && !imgFailed ? (
        <Image
          source={{ uri: photoUrl }}
          style={{ width: size - 2, height: size - 2, borderRadius: radius }}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <Text
          style={[
            styles.initial,
            { color: palette.accentBar, fontSize: Math.round(size * 0.37) },
          ]}
        >
          {initial}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  initial: {
    fontFamily: "Manrope_800ExtraBold",
  },
});
