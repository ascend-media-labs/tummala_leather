import { Link, useParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Button, Card } from '../../components/common/index.js';

export default function PaymentFailedPage() {
  const { id } = useParams();

  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
      <SeoHead title="Payment Failed — Tummala Group" />
      <Card className="p-8 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-pastel-terracotta" />
        <h1 className="mt-4 text-2xl font-semibold text-espresso-900">
          Payment Could Not Be Verified
        </h1>
        <p className="mt-2 text-sm text-espresso-700">
          Your order was not confirmed and no amount was captured. You can retry payment or return
          to your shopping bag.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {id && (
            <Link to={`/payment-pending/${id}`}>
              <Button variant="editorial">Retry Payment</Button>
            </Link>
          )}
          <Link to="/cart">
            <Button variant="secondary">Return to Bag</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
