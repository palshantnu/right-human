/** AppController: MLM, wallet requests, support tickets */
import { input } from '../../middlewares/legacyInput.js';
import { count, exists, first, insert, select, sum } from '../../utils/legacy/db.js';
import { rawUser } from '../../utils/legacy/eloquent.js';
import { now, num, PhpError } from '../../utils/legacy/php.js';
import { hashPassword } from '../../utils/password.js';
import { validateOrThrow } from '../../validators/legacy/laravelValidator.js';

/** GET /api/mlmlist/{id} */
export async function mlmList(req, res) {
  const id = req.params.id;
  const members = (await select('select * from `users` where `referral_user_id` = ?', [id])).map(rawUser);
  const wallet = await first('select * from `users` where `id` = ?', [id]);
  const groups = await select('select `users`.*, COUNT(mlmpairuniqueid) as count from `users` where `referral_user_id` = ? group by `mlmpairuniqueid` order by `count` asc', [id]);
  const usercount = await count('select * from `users` where `referral_user_id` = ?', [id]);
  const spend = await sum('select sum(`grand_total`) as aggregate from `orders` where `user_id` = ?', [id]);
  const orders = await count('select * from `orders` inner join `order_details` on `order_details`.`order_id` = `orders`.`id` where `orders`.`user_id` = ?', [id]);
  const wish = await count(
    'select `add_to_wishlists`.* from `add_to_wishlists` inner join `products` on `products`.`id` = `add_to_wishlists`.`product_id` inner join `product_variants` on `product_variants`.`id` = `add_to_wishlists`.`variant_id` where `add_to_wishlists`.`user_id` = ?',
    [id],
  );
  if (!wallet) throw new PhpError('Attempt to read property "wallet_amt" on null');

  let pairSum = 0;
  for (const g of groups) if (Number(g.count) === 2) pairSum += Number(g.count);

  return res.json({
    status: '0',
    data: members,
    pair: pairSum / 2,
    totalmember: usercount,
    star: 500,
    wallet: wallet.wallet_amt,
    spendmoney: spend,
    order: orders,
    wishlist: wish,
    referral: wallet.referalmlmuniqueid,
    message: 'data successfully',
  });
}

/** POST /api/mlmstore */
export async function mlmStore(req, res) {
  const data = req.input;
  if (!('mobile' in data)) throw new PhpError('Undefined array key "mobile"');
  if (await exists('select * from `users` where `phone` = ?', [data.mobile])) {
    return res.json({ status: '0', message: 'Mobile already exists ' });
  }
  await insert('users', { name: data.name ?? null, type: 0, phone: data.mobile, password: await hashPassword('12345678') });
  return res.json({ status: '1', message: 'User Create Successfully' });
}

/** POST /api/walletrequestsend */
export async function walletRequestSend(req, res) {
  await insert('withdrawalrequest', {
    user_id: input(req, 'user_id'),
    bankaccountnumber: input(req, 'bankaccountnumber'),
    ifsc: input(req, 'ifsc'),
    name: input(req, 'name'),
    amount: input(req, 'amount'),
    datetime: now(),
  });
  return res.json({ status: '1', message: 'Wallet request send Successfully' });
}

/** POST /api/walletlist */
export async function walletList(req, res) {
  const data = await select('select * from `withdrawalrequest` where `user_id` = ?', [input(req, 'user_id')]);
  return res.json({ status: '1', data });
}

/** POST /api/ticketsupport */
export async function ticketSupport(req, res) {
  await validateOrThrow(req.input, {
    user_id: 'required|integer',
    name: 'required|string|max:255',
    email: 'required|email|max:255',
    mobile: 'required',
    order_number: 'required|string|max:100',
    description: 'required|string',
  });
  const ts = now();
  await insert('support_tickets', {
    user_id: input(req, 'user_id'),
    name: input(req, 'name'),
    email: input(req, 'email'),
    mobile: input(req, 'mobile'),
    order_number: input(req, 'order_number'),
    description: input(req, 'description'),
    status: 'open in progress',
    assigned_to: null,
    created_at: ts,
    updated_at: ts,
  });
  return res.status(201).json({ success: true, message: 'Support ticket created successfully!' });
}

export { num };
