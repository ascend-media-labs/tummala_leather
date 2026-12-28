# Tummala Group — Order, Payment, Shipment & Refund State Transitions

## 1. Order Status (`Order.status`)
| State | Allowed Next States | Trigger |
| :--- | :--- | :--- |
| `pending_payment` | `confirmed`, `cancelled` | Online checkout creates order as `pending_payment`; moves to `confirmed` only after verified payment, or `cancelled` on expiration/user cancel. |
| `confirmed` | `processing`, `packed`, `cancelled` | COD checkout or verified online payment. |
| `processing` | `packed`, `cancelled` | Admin begins preparing leather piece. |
| `packed` | `shipped` | Packed and handed over for courier pickup. |
| `shipped` | `out_for_delivery`, `delivered` | Courier transit updates. |
| `out_for_delivery` | `delivered` | Local delivery hub. |
| `delivered` | `return_requested` | Customer receives order; eligible for return within `returnWindowDays`. |
| `return_requested` | `returned`, `delivered` | Admin approves or rejects return request. |
| `returned` | `refunded` | Returned item inspected & refund processed. |
| `cancelled` | — (terminal) | Stock restored / reservation released. |
| `refunded` | — (terminal) | Full refund completed. |

## 2. Payment Status (`Order.paymentStatus` / `Payment.status`)
- `created` → `authorized` → `captured` → `partially_refunded` → `refunded`
- `created` → `failed` (signature mismatch, gateway failure, or reservation expiry)

## 3. Shipment Status (`Order.shipmentStatus` / `Shipment.status`)
- `pending` → `label_generated` → `pickup_scheduled` → `in_transit` → `out_for_delivery` → `delivered`
- `in_transit` / `out_for_delivery` → `rto_initiated` → `rto_delivered`
- `pending` / `label_generated` → `cancelled`

## 4. Refund Status (`Order.refundStatus` / `Refund.status`)
- Order: `none` → `pending` → `partial` / `refunded`
- Refund record: `pending` → `processing` → `processed` | `failed`
