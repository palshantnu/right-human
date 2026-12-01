/** Support tickets — ProductController::ticketsupport / tikect_status / assignStaff, UserController::ticketdelete. */
import { AppError, ValidationError } from '../../utils/AppError.js';
import { first, select, update, remove } from '../../utils/legacy/db.js';

/** Staff (type 4) only see tickets assigned to them. */
export function listTickets({ adminType, userId }) {
  const staffOnly = adminType === '4';
  return select(
    `select support_tickets.*, ticket_user.name as user_name, ticket_user.phone as phone, staff_user.name as staff_name
     from support_tickets
     left join users as ticket_user on support_tickets.user_id = ticket_user.id
     left join users as staff_user on support_tickets.assigned_to = staff_user.id
     ${staffOnly ? 'where support_tickets.assigned_to = ?' : ''}
     order by support_tickets.id desc`,
    staffOnly ? [String(userId)] : [],
  );
}

async function findTicket(id, { adminType, userId }) {
  const ticket = await first('select * from support_tickets where id = ?', [id]);
  if (!ticket || (adminType === '4' && String(ticket.assigned_to) !== String(userId))) throw new AppError('Ticket not found.', 404);
  return ticket;
}

/**
 * tikect_status. The app creates tickets as "open in progress"; the old page compared against
 * "open in-progress" so most tickets could never be closed. Here: open (either spelling) <-> closed.
 */
export async function setStatus(id, status, who) {
  if (!['open in progress', 'open in-progress', 'closed'].includes(status)) throw new ValidationError({ status: ['The selected status is invalid.'] });
  await findTicket(id, who);
  await update('support_tickets', { status }, '`id` = ?', [id]);
  return { message: 'Status updated successfully' };
}

export async function assign(id, assignedTo) {
  if (!assignedTo) throw new ValidationError({ assigned_to: ['The assigned to field is required.'] });
  const staff = await first('select id from users where id = ? and type = 4', [assignedTo]);
  if (!staff) throw new ValidationError({ assigned_to: ['The selected assigned to is invalid.'] });
  const ticket = await first('select id from support_tickets where id = ?', [id]);
  if (!ticket) throw new ValidationError({ ticket_id: ['The selected ticket id is invalid.'] });
  await update('support_tickets', { assigned_to: String(assignedTo) }, '`id` = ?', [id]);
  return { message: 'Staff assigned successfully.' };
}

export async function destroy(id) {
  await remove('support_tickets', '`id` = ?', [id]);
  return { message: 'ticket  delete successfully!' };
}
