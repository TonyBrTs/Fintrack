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

type TourStepListener = (stepKey: string | null) => void;
const stepListeners = new Set<TourStepListener>();
let currentTourStepKey: string | null = null;

interface TourControls {
  next: () => void;
  prev: () => void;
  finish: () => void;
}
let activeTourControls: TourControls | null = null;

export function setActiveTourStep(stepKey: string | null): void {
  currentTourStepKey = stepKey;
  for (const fn of stepListeners) {
    fn(stepKey);
  }
}

export function getActiveTourStep(): string | null {
  return currentTourStepKey;
}

export function subscribeTourStep(listener: TourStepListener): () => void {
  stepListeners.add(listener);
  listener(currentTourStepKey);
  return () => {
    stepListeners.delete(listener);
  };
}

export function registerTourControls(controls: TourControls | null): void {
  activeTourControls = controls;
}

export function triggerTourNext(): void {
  activeTourControls?.next();
}

export function triggerTourPrev(): void {
  activeTourControls?.prev();
}

export function triggerTourFinish(): void {
  activeTourControls?.finish();
}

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
