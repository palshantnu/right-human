import { z } from 'zod';
import { optionalEmail, optionalString, requiredString } from './rules.js';

const mobile = z.preprocess((v) => (typeof v === 'string' ? v.trim() : v), z.string({ error: 'The mobile field is required.' }).regex(/^[0-9]{10}$/, { error: 'Enter a valid 10 digit mobile number.' }));
const id = z.coerce.number({ error: 'Invalid id.' }).int().positive();

export const sendOtpSchema = { body: z.object({ mobile }) };
export const verifyOtpSchema = {
  body: z.object({
    mobile,
    otp: z.string().regex(/^[0-9]{6}$/, { error: 'Enter the 6 digit OTP.' }),
    // referral code the customer arrived with (/r/{code}); optional
    ref_code: z.string().max(32).optional().nullable(),
    visitor_id: z.string().max(64).optional().nullable(),
  }),
};

export const variantBody = { body: z.object({ variant_id: id, staff_id: optionalString('staff_id', { max: 11 }) }) };
export const variantParam = { params: z.object({ variantId: id }) };
export const qtySchema = { params: z.object({ variantId: id }), body: z.object({ action: z.enum(['inc', 'dec']) }) };

const addressShape = z.object({
  name: requiredString('name', { max: 100 }),
  phone: z.string({ error: 'The phone field is required.' }).regex(/^[0-9]{10}$/, { error: 'Enter a valid 10 digit phone number.' }),
  email: optionalEmail('email'),
  pincode: z.string({ error: 'The pincode field is required.' }).regex(/^[0-9]{6}$/, { error: 'Enter a valid 6 digit pincode.' }),
  state: requiredString('state', { max: 100 }),
  city: requiredString('city', { max: 100 }),
  area: optionalString('area', { max: 150 }),
  landmark: optionalString('landmark', { max: 150 }),
  address: requiredString('address', { max: 500 }),
  type: z.enum(['Home', 'Office']).optional(),
  is_default: z.boolean().optional(),
  saturday_open: z.boolean().optional(),
  sunday_open: z.boolean().optional(),
});
export const addressSchema = { body: addressShape };
export const addressUpdateSchema = { params: z.object({ id }), body: addressShape };
export const idParam = { params: z.object({ id }) };

const checkoutBase = {
  mode: z.enum(['cart', 'direct']).default('cart'),
  variant_id: z.coerce.number().int().positive().optional(),
  coupon: optionalString('coupon', { max: 50 }),
};
export const quoteSchema = { body: z.object(checkoutBase) };
export const placeOrderSchema = {
  body: z.object({
    ...checkoutBase,
    address_id: id,
    payment: z.enum(['cod', 'partial', 'full', 'wallet'], { error: 'Choose a payment method.' }),
    staff_id: optionalString('staff_id', { max: 11 }),
  }),
};
export const confirmPaymentSchema = {
  body: z.object({
    razorpay_order_id: requiredString('razorpay_order_id', { max: 64 }),
    razorpay_payment_id: requiredString('razorpay_payment_id', { max: 64 }),
    razorpay_signature: requiredString('razorpay_signature', { max: 200 }),
  }),
};

export const profileSchema = { body: z.object({ name: requiredString('name', { max: 100 }), email: optionalEmail('email') }) };
export const withdrawalSchema = {
  body: z.object({
    bankaccountnumber: z.string().regex(/^[0-9]{6,20}$/, { error: 'Enter a valid account number.' }),
    ifsc: z.string().regex(/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/, { error: 'Enter a valid IFSC code.' }),
    name: requiredString('name', { max: 20 }),
    amount: z.coerce.number({ error: 'Enter a valid amount.' }).positive({ error: 'Enter a valid amount.' }),
  }),
};
export const listSchema = {
  query: z.object({
    q: optionalString('q', { max: 100 }),
    sort: z.enum(['featured', 'price-asc', 'price-desc', 'discount', 'newest']).optional(),
  }),
};
