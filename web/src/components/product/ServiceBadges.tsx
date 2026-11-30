import { Icon, type IconKey } from '@/components/icons/Icon';

const services: { icon: IconKey; title: string; text: string }[] = [
  { icon: 'truck', title: 'Pan-India delivery', text: 'Delivered to your city' },
  { icon: 'shield', title: 'Warranty support', text: 'As per invoice' },
  { icon: 'graduation', title: 'Setup training', text: 'Video + call support' },
  { icon: 'file', title: 'Licensing help', text: 'Guidance included' },
];

export function ServiceBadges() {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {services.map((s) => (
        <li key={s.title} className="flex flex-col items-center rounded-xl bg-surface px-2 py-3 text-center">
          <Icon name={s.icon} size={22} className="text-primary-700" />
          <span className="mt-1.5 text-caption font-bold text-ink">{s.title}</span>
          <span className="text-[0.6875rem] text-slate-500">{s.text}</span>
        </li>
      ))}
    </ul>
  );
}
