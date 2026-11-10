import type { User } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';

export const EMOJIS = [
  '😀', '😊', '😎', '🤩', '🥳', '😴', '😫', '😤',
  '😢', '🤒', '🧠', '💪', '🔥', '🎯', '🚀', '🌈',
  '🐱', '🐶', '🦊', '🐼', '👻', '🤖', '🌻', '☕',
];

export type Profile = { name: string; emoji: string };

// Nome e emoji ficam nos dados da própria conta (Supabase Auth), então acompanham você em qualquer aparelho.
export function readProfile(user: User | null | undefined): Profile {
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const name = typeof meta.display_name === 'string' ? meta.display_name.trim() : '';
  const emoji = typeof meta.avatar_emoji === 'string' && meta.avatar_emoji ? meta.avatar_emoji : '🙂';
  return { name: name || 'Meu perfil', emoji };
}

export async function saveProfile(p: Profile): Promise<void> {
  const { error } = await supabase.auth.updateUser({ data: { display_name: p.name.trim(), avatar_emoji: p.emoji } });
  if (error) throw new Error(error.message);
}
