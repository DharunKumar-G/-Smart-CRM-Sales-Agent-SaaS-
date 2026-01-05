import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import QueryChat from './pages/QueryChat';
import Customers from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import ChurnRisk from './pages/ChurnRisk';
import EmailSequences from './pages/EmailSequences';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="query" element={<QueryChat />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route path="churn-risk" element={<ChurnRisk />} />
        <Route path="sequences" element={<EmailSequences />} />
      </Route>
    </Routes>
  );
}

export default App;
