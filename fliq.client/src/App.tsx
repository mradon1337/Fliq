import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { DirectionProvider } from '@/direction/DirectionProvider';
import { AppLayout } from '@/layout/AppLayout';
import { DeckPage } from '@/pages/DeckPage';
import { DecksPage } from '@/pages/DecksPage';
import { FlashcardsPage } from '@/pages/FlashcardsPage';
import { HardWordsPage } from '@/pages/HardWordsPage';
import { HomePage } from '@/pages/HomePage';
import { LeaguePage } from '@/pages/LeaguePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { QuizPage } from '@/pages/QuizPage';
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
      { path: 'slowka/:id', element: <WordPage /> },
      { path: 'trudne', element: <HardWordsPage /> },
      { path: 'talie', element: <DecksPage /> },
      { path: 'talie/:id', element: <DeckPage /> },
      { path: 'liga', element: <LeaguePage /> },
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
            <RouterProvider router={router} />
          </ProgressProvider>
        </AccentProvider>
      </DirectionProvider>
    </ThemeProvider>
  );
}
