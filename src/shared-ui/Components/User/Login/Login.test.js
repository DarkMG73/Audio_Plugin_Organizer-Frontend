import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import Login from './Login';
import authReducer from '../../../store/authSlice';
import audioToolDataReducer from '../../../store/audioToolDataSlice';
import loadingRequestsReducer from '../../../store/loadingRequestsSlice';

jest.mock('../../../storage/userDB', () => ({
  sign_inAUser: jest.fn(),
  setUserCookie: jest.fn(() => Promise.resolve()),
  addToUserNameMemory: jest.fn(),
  requestPasswordReset: jest.fn(),
}));

jest.mock('../../../Hooks/GatherToolData', () =>
  jest.fn(() => Promise.resolve({})),
);

function renderLogin() {
  const store = configureStore({
    reducer: {
      auth: authReducer,
      toolsData: audioToolDataReducer,
      loadingRequests: loadingRequestsReducer,
    },
  });
  return render(
    <Provider store={store}>
      <Login />
    </Provider>,
  );
}

describe('Login a11y', () => {
  test('renders labeled email, password, and submit controls', () => {
    renderLogin();
    const email = document.getElementById('apo-login-email');
    const password = document.getElementById('apo-login-password');
    expect(email).toBeTruthy();
    expect(password).toBeTruthy();
    expect(email.closest('label').getAttribute('for')).toBe('apo-login-email');
    expect(password.closest('label').getAttribute('for')).toBe(
      'apo-login-password',
    );
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
    expect(document.querySelectorAll('#apo-login-email')).toHaveLength(1);
    expect(document.querySelectorAll('#apo-login-password')).toHaveLength(1);
  });
});
