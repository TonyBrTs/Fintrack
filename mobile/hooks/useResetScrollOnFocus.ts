import { useCallback, type RefObject } from "react";
import { useFocusEffect } from "expo-router";

interface ScrollableRef {
  scrollTo?: (options: { y?: number; animated?: boolean }) => void;
  scrollToOffset?: (options: { offset: number; animated?: boolean }) => void;
}

/**
 * Resets a ScrollView or FlatList back to the top every time the screen/tab gains focus
 * so menus and tabs never stay stuck halfway down when navigating back.
 */
export function useResetScrollOnFocus<T extends ScrollableRef>(ref: RefObject<T | null>) {
  useFocusEffect(
    useCallback(() => {
      const node = ref.current;
      if (!node) return;
      if (typeof node.scrollTo === "function") {
        node.scrollTo({ y: 0, animated: false });
      } else if (typeof node.scrollToOffset === "function") {
        node.scrollToOffset({ offset: 0, animated: false });
      }
    }, [ref])
  );
}
