import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {installStaticHostApiBridge} from './services/apiBridge.ts';

installStaticHostApiBridge();

createRoot(document.getElementById('root')!).render(<App />);
