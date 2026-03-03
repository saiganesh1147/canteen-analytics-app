export const darkTheme = {
  // Softer dark backgrounds (not pure black)
  background: '#1a1b1f',      // Soft dark gray instead of #0e0f14
  surface: '#24252a',         // Lighter than background for depth
  surfaceElevated: '#2d2e33', // For elevated cards/modals
  border: '#34353a',          // Subtle border
  
  // Enhanced text hierarchy
  white: '#ffffff',           // High-contrast for primary headings
  text: '#e4e4e7',           // Slightly softer for body text
  muted: '#a1a1aa',          // Muted gray for secondary text
  helper: '#71717a',         // Low contrast for helper/placeholder text
  
  // Brand colors - orange only for active states
  accent: '#ff6b35',         // Softer, warmer orange
  accentMuted: '#ff6b3533',  // 20% opacity for subtle highlights
  
  // Status colors
  positive: '#34d399',
  negative: '#f87171',
};

export const lightTheme = {
  // Light backgrounds with subtle warmth
  background: '#f9fafb',     // Off-white instead of stark white
  surface: '#ffffff',        // Pure white for cards
  surfaceElevated: '#ffffff',
  border: '#e5e7eb',         // Soft border
  
  // Enhanced text hierarchy
  white: '#111827',          // Dark for headings in light mode
  text: '#374151',           // Medium gray for body
  muted: '#6b7280',          // Muted for secondary
  helper: '#9ca3af',         // Light gray for helper text
  
  // Brand colors
  accent: '#ff6b35',
  accentMuted: '#ff6b3533',
  
  // Status colors
  positive: '#34d399',
  negative: '#f87171',
};

export type Theme = typeof darkTheme;

// Default export for backward compatibility
export const theme = darkTheme;

