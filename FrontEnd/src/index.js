import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import rootReducer from "./slices";

import flatpickr from 'flatpickr';
import { Turkish } from 'flatpickr/dist/l10n/tr';
import { setLocale } from 'yup';

flatpickr.localize({ ...Turkish, yearAriaLabel: 'Yıl', monthAriaLabel: 'Ay', hourAriaLabel: 'Saat', minuteAriaLabel: 'Dakika' });
setLocale({
  mixed: { default: 'Geçersiz değer.', required: 'Bu alan zorunludur.', notType: 'Geçerli bir değer girin.' },
  number: { min: 'Değer en az ${min} olmalı.', max: 'Değer en fazla ${max} olmalı.' },
  string: { email: 'Geçerli bir e-posta adresi girin.', min: 'En az ${min} karakter girin.' }
});

const store = configureStore({ reducer: rootReducer, devTools: true });

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <Provider store={store}>
    <React.Fragment>
      <BrowserRouter basename={process.env.PUBLIC_URL}>
        <App />
      </BrowserRouter>
    </React.Fragment>
  </Provider>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();