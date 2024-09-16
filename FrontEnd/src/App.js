import React from 'react';
import './assets/scss/themes.scss';
import Route from './Routes';
import { Provider } from 'react-redux';
import store from './store';
import { PocketBaseProvider, pb } from './PocketBaseContext';

function App() {
  return (
    <Provider store={store}>
      <PocketBaseProvider>
        <React.Fragment>
          <Route />
        </React.Fragment>
      </PocketBaseProvider>
    </Provider>
  );
}

export default App;
export { pb };