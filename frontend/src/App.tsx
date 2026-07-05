import { useEffect } from 'react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from './store/store';
import { useAppDispatch } from './store/hooks';
import { fetchMe } from './store/authSlice';
import AppRoutes from './routes/AppRoutes';
import './styles.css';

function AuthBootstrap() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    dispatch(fetchMe());
  }, [dispatch]);
  return <AppRoutes />;
}

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <AuthBootstrap />
      </BrowserRouter>
    </Provider>
  );
}