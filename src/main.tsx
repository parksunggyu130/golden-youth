import { render } from 'preact';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import './index.css';
import { App } from './app.tsx';

render(<App />, document.getElementById('app')!);
