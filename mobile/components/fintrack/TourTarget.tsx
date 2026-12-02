import React, { useEffect, useRef, type ComponentRef } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

export interface TourRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type Measurer = () => Promise<TourRect | null>;

const targetRegistry = new Map<string, Measurer>();

export function measureTourTarget(id: string): Promise<TourRect | null> {
  const fn = targetRegistry.get(id);
  if (!fn) return Promise.resolve(null);
  return fn();
}

interface TourTargetProps {
  id: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function TourTarget({ id, style, children }: TourTargetProps) {
  const viewRef = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    const measure: Measurer = () =>
      new Promise((resolve) => {
        if (!viewRef.current) {
          resolve(null);
          return;
        }
        viewRef.current.measureInWindow((x: number, y: number, width: number, height: number) => {
          if (width > 0 && height > 0) {
            resolve({ x, y, width, height });
          } else {
            resolve(null);
          }
        });
      });

    targetRegistry.set(id, measure);
    return () => {
      if (targetRegistry.get(id) === measure) {
        targetRegistry.delete(id);
      }
    };
  }, [id]);

  return (
    <View ref={viewRef} collapsable={false} style={style}>
      {children}
    </View>
  );
}
