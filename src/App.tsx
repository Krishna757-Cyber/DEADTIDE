import { lazy, Suspense, useEffect, useState } from 'react';
import { applyFontThemeToDocument, applyThemeToDocument } from './theme/tokens';
import { useThemeStore } from './theme/useSceneTheme';
import { TopBar } from './ui/TopBar';
import { ThemeStudioDrawer } from './ui/ThemeStudioDrawer';
import { LiteBackdrop } from './world/LiteBackdrop';
import { Landing } from './routes/Landing';
import { Scan } from './routes/Scan';
import { Explorer } from './routes/Explorer';
import { Passport } from './routes/Passport';
import { About } from './routes/About';

const WorldCanvas = lazy(() =>
  import('./world/WorldCanvas').then((m) => ({ default: m.WorldCanvas }))
);

export function App() {
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const tokens = useThemeStore((s) => s.tokens);
  const fontTheme = useThemeStore((s) => s.fontTheme);
  const liteMode = useThemeStore((s) => s.liteMode);
  const setCustomInput = useThemeStore((s) => s.setCustomInput);

  useEffect(() => {
    applyThemeToDocument(tokens);
  }, [tokens]);

  useEffect(() => {
    applyFontThemeToDocument(fontTheme);
  }, [fontTheme]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const themeParam = params.get('theme');
    if (themeParam) {
      try {
        const decoded = JSON.parse(atob(themeParam));
        setCustomInput(decoded);
      } catch {
        // Ignore invalid shared theme URL
      }
    }
  }, [setCustomInput]);

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (next: string) => {
    if (next === route) return;
    window.history.pushState({}, '', next);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <>
      {liteMode ? (
        <LiteBackdrop route={route} />
      ) : (
        <Suspense fallback={null}>
          <WorldCanvas route={route} />
        </Suspense>
      )}

      <TopBar route={route} navigate={navigate} />
      <ThemeStudioDrawer />

      {route === '/' && <Landing navigate={navigate} />}
      {route === '/scan' && <Scan navigate={navigate} />}
      {route === '/explore' && <Explorer navigate={navigate} />}
      {route === '/passport' && <Passport />}
      {route === '/about' && <About />}
    </>
  );
}

export default App;
