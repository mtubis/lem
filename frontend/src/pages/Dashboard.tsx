import { Link } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';

export default function Dashboard() {
  const { user } = useAppSelector((s) => s.auth);
  const leCount = useAppSelector((s) => s.legalEntities.items.length);
  const buCount = useAppSelector((s) => s.businessUnits.items.length);
  const svcCount = useAppSelector((s) => s.services.items.length);

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      <p>Welcome, {user?.email}. Your roles: {user?.roles.filter((r) => r !== 'ROLE_USER').join(', ')}</p>
      <div className="cards">
        <Link to="/legal-entities" className="card" data-cy="card-legal-entities">
          <h3>Legal Entities</h3>
          <span className="count">{leCount}</span>
        </Link>
        <Link to="/business-units" className="card" data-cy="card-business-units">
          <h3>Business Units</h3>
          <span className="count">{buCount}</span>
        </Link>
        <Link to="/services" className="card" data-cy="card-services">
          <h3>Services</h3>
          <span className="count">{svcCount}</span>
        </Link>
      </div>
    </div>
  );
}