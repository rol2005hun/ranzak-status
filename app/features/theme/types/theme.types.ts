export type ThemeId =
  'default' | 'dark' | 'ocean' | 'rose' | 'forest' | 'sunset' | 'midnight' | 'nord';

export interface ThemeOption {
  id: ThemeId;
  label: string;
  icon: string;
  dark: boolean;
}

export interface CustomColor {
  hex: string;
  h: number;
  s: number;
  l: number;
}
