/**
 * Sidebar — same items, order and permission rules as the old panel (layouts/admin.blade.php).
 *  perm:  rolepermission key(s); the item shows when the user has ANY of them
 *  types: users.type values that see the item ('1' super admin, '4' staff, '5' manager)
 *  soon:  module not ported yet (opens a "coming soon" page)
 */
export const MENU = [
  { label: 'Dashboard', to: '/', end: true, icon: 'dashboard' },
  {
    label: 'General Settings',
    perm: ['genralsetting'],
    icon: 'settings',
    children: [
      { label: 'Website Content', to: '/g-s/website-content', perm: ['websitecontent'], soon: true },
      { label: 'Manage Whatsapp', to: '/g-s/whatsapp', perm: ['managewhatsapp'], soon: true },
      { label: 'Customer Care', to: '/g-s/customer-care', perm: ['customercare'], soon: true },
      { label: 'Manage Numbers', to: '/g-s/manage-number', perm: ['managenumber'], soon: true },
      { label: 'FAQs', to: '/g-s/faqs', perm: ['faqs'], soon: true },
      { label: 'Website Slider', to: '/g-s/website-slider', perm: ['websiteslider'], soon: true },
    ],
  },
  {
    label: 'Manage Section',
    perm: ['managesection'],
    icon: 'sections',
    children: [{ label: 'Product Categories', to: '/section/product', perm: ['productcategories'], soon: true }],
  },
  { label: 'Employee', to: '/employee', perm: ['employee'], icon: 'users', soon: true },
  { label: 'Customer', to: '/customers', perm: ['customer'], icon: 'users', soon: true },
  { label: 'Gallery', to: '/gallery', perm: ['gallery'], icon: 'image', soon: true },
  { label: 'Payment Gateway', to: '/payment-gateway', perm: ['paymentgateway'], icon: 'card', soon: true },
  { label: 'Notification', to: '/notification', perm: ['notification'], icon: 'bell', soon: true },
  { label: 'Product', to: '/product', perm: ['product'], icon: 'box', soon: true },
  {
    label: 'Order',
    perm: ['order'],
    icon: 'cart',
    children: [
      { label: 'All Order', to: '/orders', end: true },
      { label: 'Online Staff Order', to: '/orders/online' },
      { label: 'Offline Staff Order', to: '/orders/offline' },
    ],
  },
  { label: 'Ticket', to: '/tickets', icon: 'ticket' },
  {
    label: 'Commision',
    icon: 'percent',
    children: [
      { label: 'Excel commision', to: '/commission/excel', soon: true },
      { label: 'Commision Bank Statment', to: '/commission/bank-statement', soon: true },
    ],
  },
  {
    label: 'Pos Sale',
    perm: ['possale'],
    icon: 'pos',
    children: [
      { label: 'Pos Sale', to: '/pos', end: true, soon: true },
      { label: 'Pos List', to: '/pos/list' },
      { label: 'Add Bank', to: '/pos/bank', soon: true },
      { label: 'Stock Add', to: '/pos/stock', soon: true },
      { label: 'Stock Alert List', to: '/pos/stock-alerts', soon: true },
    ],
  },
  { label: 'Role Permission', to: '/role-permission', types: ['1'], icon: 'shield', soon: true },
  { label: 'Deeplinking', to: '/deeplinking', types: ['4'], icon: 'link', soon: true },
  { label: 'Cancel Orders', to: '/cancel-orders', perm: ['possale'], icon: 'x' },
];

/** Filters MENU for the logged-in user. */
export function visibleMenu({ can, isType }) {
  const allowed = (item) => (!item.perm || can(...item.perm)) && (!item.types || isType(...item.types));
  return MENU.filter(allowed)
    .map((item) => (item.children ? { ...item, children: item.children.filter(allowed) } : item))
    .filter((item) => !item.children || item.children.length > 0);
}
