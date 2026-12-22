import { redirect } from 'next/navigation';

// KOKO AGENTIC is the product home. The original board remains available at /board.
export default function Home() {
  redirect('/koko');
}
