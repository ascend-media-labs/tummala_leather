import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Button, Card } from '../../components/common/index.js';

export default function PaymentFailedPage() {
  const copy = useStoreCopy('PaymentFailed');

  const { id } = useParams();

  return (
    <div className="py-14">
      <SeoHead title="Payment Failed — Tummala Group" />
      <Card className="p-8 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-pastel-terracotta" />
        <h1 className="mt-4 text-2xl font-semibold text-espresso-900">
          {copy.paymentCouldNotBeVerified}
        </h1>
        <p className="mt-2 text-sm text-espresso-700">{copy.yourOrderWasNotConfirmedAnd}</p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {id && (
            <Link to={`/payment-pending/${id}`}>
              <Button variant="editorial">{copy.retryPayment}</Button>
            </Link>
          )}
          <Link to="/cart">
            <Button variant="secondary">{copy.returnToBag}</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
