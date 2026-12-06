import { ReactNode } from 'react';

export interface Position {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface AppConfig {
  id: string;
  title: string;
  icon: ReactNode;
  component: ReactNode;
  defaultWidth?: number;
  defaultHeight?: number;
}

export type WindowAnimationStatus =
  | 'opening'
  | 'open'
  | 'closing'
  | 'minimizing'
  | 'minimized'
  | 'restoring';

export interface WindowState {
  id: string;
  appId: string;
  title: string;
  position: Position;
  size: Size;
  prevBounds?: {
    position: Position;
    size: Size;
  };
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
  status: WindowAnimationStatus;
}
