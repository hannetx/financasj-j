import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import { App } from './App';
import { ThemeProvider } from './context/ThemeContext';
import { MonthProvider } from './context/MonthContext';
import { DataProvider } from './context/DataContext';
import { Toaster } from './components/ui/sonner';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <DataProvider>
        <MonthProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
          <Toaster />
        </MonthProvider>
      </DataProvider>
    </ThemeProvider>
  </StrictMode>,
);
