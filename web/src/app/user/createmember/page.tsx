import { permanentRedirect } from 'next/navigation';

/** Old MLM "Add member" URL. The MLM team program is closed (Dec 2026); partners use Refer & Earn. */
export default function CreateMemberPage() {
  permanentRedirect('/user/dashboard');
}
