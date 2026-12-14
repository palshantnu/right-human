/**
 * Sidebar — same items, order and permission rules as the old panel (layouts/admin.blade.php).
 *  perm:  rolepermission key(s); the item shows when the user has ANY of them
 *  types: users.type values that see the item ('1' super admin, '4' staff, '5' manager)
 */
export const MENU = [
  { label: 'Dashboard', to: '/', end: true, icon: 'dashboard' },
  {
    label: 'General Settings',
    perm: ['genralsetting'],
    icon: 'settings',
    children: [
      { label: 'Website Content', to: '/g-s/website-content', perm: ['websitecontent'] },
      { label: 'Manage Whatsapp', to: '/g-s/whatsapp', perm: ['managewhatsapp'] },
      { label: 'Customer Care', to: '/g-s/customer-care', perm: ['customercare'] },
      { label: 'Manage Numbers', to: '/g-s/manage-number', perm: ['managenumber'] },
      { label: 'FAQs', to: '/g-s/faqs', perm: ['faqs'] },
      { label: 'Website Slider', to: '/g-s/website-slider', perm: ['websiteslider'] },
    ],
  },
  {
    label: 'Manage Section',
    perm: ['managesection'],
    icon: 'sections',
    children: [{ label: 'Product Categories', to: '/section/product', perm: ['productcategories'] }],
  },
  { label: 'Employee', to: '/employee', perm: ['employee'], icon: 'users' },
  { label: 'Customer', to: '/customers', perm: ['customer'], icon: 'users' },
  { label: 'Gallery', to: '/gallery', perm: ['gallery'], icon: 'image' },
  { label: 'Payment Gateway', to: '/payment-gateway', perm: ['paymentgateway'], icon: 'card' },
  { label: 'Notification', to: '/notification', perm: ['notification'], icon: 'bell' },
  { label: 'Product', to: '/product', perm: ['product'], icon: 'box' },
  { label: 'Ratings & Reviews', to: '/reviews', perm: ['product'], icon: 'star' },
  { label: 'Blog', to: '/blogs', perm: ['websitecontent'], icon: 'pen' },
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
  { label: 'Referral Program', to: '/referrals', icon: 'link' },
  { label: 'AI Assistant', to: '/ai', icon: 'sparkles' },
  { label: 'App Update', to: '/app-update', icon: 'phone' },
  {
    label: 'Commision',
    icon: 'percent',
    children: [
      { label: 'Excel commision', to: '/commission/excel' },
      { label: 'Commision Bank Statment', to: '/commission/bank-statement' },
      { label: 'Staff Commission', to: '/commission/staff' },
    ],
  },
  {
    label: 'Pos Sale',
    perm: ['possale'],
    icon: 'pos',
    children: [
      { label: 'Pos Sale', to: '/pos', end: true },
      { label: 'Pos List', to: '/pos/list' },
      { label: 'Add Bank', to: '/pos/bank' },
      { label: 'Stock Add', to: '/pos/stock' },
      { label: 'Stock Alert List', to: '/pos/stock-alerts' },
    ],
  },
  { label: 'Role Permission', to: '/role-permission', types: ['1'], icon: 'shield' },
  { label: 'Deeplinking', to: '/deeplinking', types: ['4'], icon: 'link' },
  { label: 'Cancel Orders', to: '/cancel-orders', perm: ['possale'], icon: 'x' },
];

/** Filters MENU for the logged-in user. */
export function visibleMenu({ can, isType }) {
  const allowed = (item) => (!item.perm || can(...item.perm)) && (!item.types || isType(...item.types));
  return MENU.filter(allowed)
    .map((item) => (item.children ? { ...item, children: item.children.filter(allowed) } : item))
    .filter((item) => !item.children || item.children.length > 0);
}
