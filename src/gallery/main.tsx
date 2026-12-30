import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { applyAppearance, loadAppearance } from '../ui/appearance.ts';
import { Gallery } from './Gallery.tsx';
import '../ui/tokens.css';
import '../ui/base.css';
import '../ui/components.css';
import '../ui/blocks.css';
import './gallery.css';

applyAppearance(loadAppearance());
createRoot(document.getElementById('root')!).render(<StrictMode><Gallery /></StrictMode>);
