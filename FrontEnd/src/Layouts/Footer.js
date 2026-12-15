import React from 'react';
import packageJson from '../../package.json';

export default function Footer() {
  return (
    <footer className="reform-footer">
      <span>© {new Date().getFullYear()} Reform Panel</span>
      <span className="reform-version">Sürüm {packageJson.version}</span>
    </footer>
  );
}
