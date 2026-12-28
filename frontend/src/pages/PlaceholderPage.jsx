import { Link } from 'react-router-dom';

export default function PlaceholderPage({ title, description, backTo = '/' }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <div className="card-pastel p-10">
        <h1 className="text-3xl font-semibold text-espresso-900">{title}</h1>
        <p className="mt-3 text-sm text-espresso-700">{description}</p>
        <div className="mt-6">
          <Link to={backTo} className="btn-secondary">
            Go Back
          </Link>
        </div>
      </div>
    </div>
  );
}
