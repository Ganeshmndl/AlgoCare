import { createTheme } from '@mui/material/styles';

export function makeTheme(mode = 'light', module = 'patient') {
  const isDark = mode === 'dark';
  const moduleSecondary = {
    patient: '#0ea5a4',     // soft teal
    pediatric: '#93c5fd',   // pastel blue
    emergency: '#64748b',   // cool neutral slate
    staff: '#8fb996',       // sage green
    admin: '#8fb996'
  }[module] || '#2563eb';
  return createTheme({
    shape: { borderRadius: 14 },
    typography: {
      h5: { fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 }
    },
    palette: {
      mode,
      primary: { main: '#219ebc' },
      secondary: { main: moduleSecondary },
      error: { main: '#ef4444' },
      warning: { main: '#ffb703' },
      info: { main: '#023047' },
      background: isDark ? { default: '#0f172a', paper: 'rgba(30,41,59,0.5)' } : { default: '#e0f2f8', paper: '#ffffff' },
      text: isDark ? { primary: '#e2e8f0', secondary: '#94a3b8' } : { primary: '#333333', secondary: '#475569' }
    },
    components: {
      MuiButton: {
        defaultProps: { size: 'medium' }
      },
      MuiChip: {
        defaultProps: { size: 'small', variant: 'filled' }
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backdropFilter: 'saturate(180%) blur(12px)',
            backgroundColor: isDark ? 'rgba(30,41,59,0.5)' : 'rgba(255,255,255,0.9)',
            borderRadius: 14,
            border: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(2,48,71,0.06)'
          }
        }
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backdropFilter: 'blur(12px)',
            border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0,0,0,0.06)'
          }
        }
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            background: isDark
              ? 'linear-gradient(135deg, rgba(16,185,129,0.25), rgba(30,41,59,0.6))'
              : 'linear-gradient(135deg, rgba(16,185,129,0.18), rgba(2,48,71,0.15))',
            backdropFilter: 'blur(8px)'
          }
        }
      }
    }
  });
}

export default makeTheme;
