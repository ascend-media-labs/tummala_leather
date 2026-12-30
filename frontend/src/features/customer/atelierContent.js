export const atelierStory = `At Tummala Group, we design leather goods around the things you carry. A work bag needs room for a laptop and an easy place to reach your keys. A wallet should keep your cards close without filling your pocket. Those small decisions shape our collection of bags, belts and everyday accessories.

Our palette moves from soft ivory and muted pastels to cognac and deep brown. Look closely at the grain, the edges and the way the stitching follows each curve. With use, leather takes on marks and changes in tone that make each piece personal.

Choosing your first piece? Start with what you carry on a typical day. Check the measurements and material notes on the product page, or ask our team to help you compare two styles.`;

export function storyFor(about) {
  const story = about?.story?.trim();
  return !story ||
    story ===
      'Tummala Group crafts timeless, pastel-inspired full-grain leather bags, wallets, and belts with artisanal attention to detail.'
    ? atelierStory
    : story;
}

export const policies = {
  shippingPolicy: `Delivery availability
Enter your six-digit PIN code on the product page to check delivery to your area in India. Review the delivery estimate and any shipping charges before placing your order. Include your building name, street, locality and a reachable phone number.

Tracking a parcel
Open Track Order and enter your order number and the phone number used for delivery. Once shipment details are available, you can follow the parcel through the delivery timeline.

Delivery problems
If tracking stops updating, a parcel arrives damaged or a delivery is marked complete but has not reached you, contact us with the order number and a short description. Keep the packaging and any photos of damage while we look into it.`,

  returnPolicy: `Checking eligibility
Return eligibility and the time allowed after delivery depend on the item. Check the product details for your piece. If you are unsure, contact us with your order number before sending anything back.

Starting a return
Sign in, open My Orders and select the delivered order. Choose Request Return, identify the item and quantity, and tell us why you are returning it. For a damaged or incorrect item, include photos if available. Keep the item, tags and packaging together while you wait for instructions.

Following a refund
You can check the progress of your request and any refund in Returns & Refunds under My Account. If a processed refund has not appeared, contact us with the order number and refund reference, if available.`,

  cancellationPolicy: `Cancelling an order
Open My Orders, select the order and choose Cancel Order. This option is available while payment is pending or the order is confirmed or processing. Check that the status changes to Cancelled before placing a replacement order.

After packing
Once an order has been packed or shipped, online cancellation is no longer available. Contact us if you need help. For delivered items, check the Return and Refund Policy for eligibility.

Payments
If you were charged for a cancelled order, contact us with your order number and payment reference so we can check the transaction.`,

  privacyPolicy: `Information we use
When you create an account, place an order or contact us, we use details such as your name, contact information, delivery address, order history and messages. These help us manage your account, fulfil purchases, handle returns and respond to questions.

Payments and deliveries
Payment providers process transactions and provide payment status and reference details. Delivery partners receive the contact and address information needed to deliver or collect your parcel.

Your choices
Visit the Privacy & Consent Center to manage marketing preferences or submit a request to access, correct or delete information. You can also use it to withdraw consent or raise a privacy concern. For help finding a request, contact us with its reference number.`,

  cookiePolicy: `How the store remembers your choices
We use cookies and browser storage to support sign-in, remember your cookie choices and keep items in your shopping bag between visits. Clearing browser data may sign you out or remove items from a guest bag.

Optional features
Analytics helps us understand which pages and products visitors use. Marketing preferences control optional campaign tracking. Choose Essential Only to continue shopping without enabling optional categories, or use Customize to choose them separately.

Changing preferences
Open the Privacy & Consent Center to review your selections. If you use another browser or device, check your choices there as well.`,

  termsOfService: `Shopping with Tummala Group
Review the selected colour, size, quantity and total before placing your order. Leather can vary in grain and tone, and screens can display colours differently. Contact us before ordering if you need help with a measurement or finish.

Orders and payments
Prices are shown in Indian rupees. Checkout shows the order summary, applicable discounts and delivery charges. Availability depends on stock and delivery coverage. Check your order status before retrying a payment if you have already been charged.

Account and order support
Keep your sign-in details private and your shipping information current. Use My Orders to check purchases. Our Shipping, Cancellation, and Return and Refund policies explain the options available at each stage of an order.`,
};

export function policyFor(key, saved) {
  const text = saved?.trim();
  return text && !text.startsWith('[Placeholder') ? text : policies[key];
}
