import React from 'react';
import './assets/scss/themes.scss';
import Route from './Routes';
import PocketBase from 'pocketbase';

// PocketBase server URL
export const pb = new PocketBase('http://127.0.0.1:8090');

function App() {
  return (
    <React.Fragment>
      <Route pb={pb} />
    </React.Fragment>
  );
}

export default App;