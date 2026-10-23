import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AccountProvider } from '@/account/AccountProvider';
import { DirectionProvider } from '@/direction/DirectionProvider';
import { AppLayout } from '@/layout/AppLayout';
import { AboutPage } from '@/pages/AboutPage';
import { DeckPage } from '@/pages/DeckPage';
import { DecksPage } from '@/pages/DecksPage';
import { FlashcardsPage } from '@/pages/FlashcardsPage';
import { HardWordsPage } from '@/pages/HardWordsPage';
import { HomePage } from '@/pages/HomePage';
import { LeaguePage } from '@/pages/LeaguePage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PolishPage } from '@/pages/PolishPage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { QuizPage } from '@/pages/QuizPage';
import { StatsPage } from '@/pages/StatsPage';
import { TypePage } from '@/pages/TypePage';
import { WordPage } from '@/pages/WordPage';
import { WordsPage } from '@/pages/WordsPage';
import { ProgressProvider } from '@/progress/ProgressProvider';
import { AccentProvider } from '@/speech/AccentProvider';
import { ThemeProvider } from '@/theme/ThemeProvider';

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'quiz', element: <QuizPage /> },
      { path: 'wpisz', element: <TypePage /> },
      { path: 'fiszki', element: <FlashcardsPage /> },
      { path: 'slowka', element: <WordsPage /> },
      { path: 'slowka/:slug', element: <WordPage /> },
      { path: 'po-angielsku/:slug', element: <PolishPage /> },
      { path: 'trudne', element: <HardWordsPage /> },
      { path: 'talie', element: <DecksPage /> },
      { path: 'talie/:id', element: <DeckPage /> },
      { path: 'statystyki', element: <StatsPage /> },
      { path: 'liga', element: <LeaguePage /> },
      { path: 'logowanie', element: <LoginPage /> },
      { path: 'o-fliq', element: <AboutPage /> },
      { path: 'prywatnosc', element: <PrivacyPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export function App() {
  return (
    <ThemeProvider>
      <DirectionProvider>
        <AccentProvider>
          <ProgressProvider>
            <AccountProvider>
              <RouterProvider router={router} />
            </AccountProvider>
          </ProgressProvider>
        </AccentProvider>
      </DirectionProvider>
    </ThemeProvider>
  );
}
