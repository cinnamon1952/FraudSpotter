import { ThemeProvider as NextThemesProvider } from 'next-themes';

export default function ThemeProvider({ children }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      value={{ light: 'light', dark: 'dark' }}
      themes={["light", "dark", "system"]}
    >
      {children}
    </NextThemesProvider>
  );
}


