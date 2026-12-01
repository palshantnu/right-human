/** CoupanController::availableCoupan / coupanCheck */
import { exists, first, select } from '../../utils/legacy/db.js';
import { models } from '../../utils/legacy/eloquent.js';
import { div, isNumeric, now, num, truthy } from '../../utils/legacy/php.js';

export async function availableCoupans() {
  const rows = await select("select * from `coupans` where `coupan_status` = '1' and `coupans`.`deleted_at` is null");
  return models(rows, { softDeletes: true });
}

/** PHP 8 `$a <= $b` for the values used here */
function lte(a, b) {
  if (a === null || b === null || a === undefined || b === undefined) return Number(truthy(a)) <= Number(truthy(b));
  if (isNumeric(a) && isNumeric(b)) return Number(a) <= Number(b);
  return String(a) <= String(b);
}

export async function coupanCheck(code, amount, userId) {
  let status;
  let msg;
  let coupandata;

  if (await exists('select * from `coupans` where `coupan_code` = ? and `coupans`.`deleted_at` is null', [code])) {
    const coupan = await first('select * from `coupans` where `coupan_code` = ? and `coupans`.`deleted_at` is null', [code]);
    const nowStr = now();
    const active = await exists(
      'select * from `user_coupans` where `coupan_id` = ? and `user_id` = ? and `end_date` >= ? and `status` = 1',
      [coupan.id, userId, nowStr],
    );
    if (active) {
      const uc = await first(
        'select `user_coupans`.*, `coupans`.`coupan_code`, `coupans`.`coupan_value`, `coupans`.`coupan_for`, `coupans`.`coupan_type`, `coupans`.`minimum_order_amt_redeem` as `minimum_ordamt` from `user_coupans` inner join `coupans` on `coupans`.`id` = `user_coupans`.`coupan_id` where `user_coupans`.`coupan_id` = ? and `user_coupans`.`user_id` = ? and `user_coupans`.`end_date` >= ? and `user_coupans`.`status` = 1',
        [coupan.id, userId, nowStr],
      );
      if (lte(uc.minimum_ordamt, amount)) {
        const value = uc.coupan_value;
        let discountAmt;
        let grandTotal;
        let typeValue;
        if (uc.coupan_type === 'fixed') {
          discountAmt = value;
          grandTotal = num(amount) - num(value);
          typeValue = `₹ ${value}`;
        } else {
          discountAmt = div(value, amount) * 100;
          grandTotal = num(amount) - discountAmt;
          typeValue = `${value} %`;
        }
        coupandata = {
          coupan_id: uc.coupan_id,
          coupan_code: uc.coupan_code,
          coupan_discount: discountAmt,
          coupan_value: typeValue,
          grand_total: grandTotal,
        };
        status = 1;
        msg = '';
      } else {
        status = 0;
        msg = `For redeem this coupan minimum order amount ₹${uc.minimum_ordamt ?? ''} require.`;
        coupandata = [];
      }
    } else {
      status = 0;
      msg = 'Coupan Code Expire';
      coupandata = [];
    }
  } else {
    status = 0;
    msg = 'Coupan Code Invalid';
    coupandata = [];
  }
  return { status, msg, coupandata };
}
