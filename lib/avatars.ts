export interface AvatarOption {
  id: string;
  name: string;
  subtitle: string;
  src: string;
}

export const ADMIN_AVATAR: AvatarOption = {
  id: "admin-master-butcher",
  name: "Master Butcher Bull",
  subtitle: "Shop Owner & Admin Crest",
  src: "/avatars/admin-master-butcher.jpg",
};

export const CUSTOMER_AVATARS: readonly AvatarOption[] = [
  {
    id: "customer-bull",
    name: "The Prime Steer",
    subtitle: "Arlington Heights Flagship",
    src: "/avatars/customer-bull.jpg",
  },
  {
    id: "customer-boar",
    name: "The Thuringian Boar",
    subtitle: "Thüringer Wald Heritage",
    src: "/avatars/customer-boar.jpg",
  },
  {
    id: "customer-rooster",
    name: "The Heritage Rooster",
    subtitle: "Counter Classic",
    src: "/avatars/customer-rooster.jpg",
  },
  {
    id: "customer-ram",
    name: "The Highland Ram",
    subtitle: "Butcher Reserve",
    src: "/avatars/customer-ram.jpg",
  },
  {
    id: "customer-stag",
    name: "The Wartburg Stag",
    subtitle: "Thuringia Forest",
    src: "/avatars/customer-stag.jpg",
  },
] as const;

export const DEFAULT_CUSTOMER_AVATAR = CUSTOMER_AVATARS[0].src;

export function resolveAvatarSrc(person: { avatar?: string | null; role?: string | null; email?: string | null }): string {
  // Only a real image path counts. Older accounts hold a name such as "default:pig", which is not an image.
  if (person.avatar && /^(\/|https?:|data:)/.test(person.avatar)) return person.avatar;
  if (person.role === "admin" || person.role === "owner" || person.role === "manager") {
    return ADMIN_AVATAR.src;
  }
  // Deterministic pick from the 5 customer portraits based on email so each customer gets a rich portrait by default
  const seed = (person.email ?? "").trim().toLowerCase();
  if (!seed) return DEFAULT_CUSTOMER_AVATAR;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return CUSTOMER_AVATARS[hash % CUSTOMER_AVATARS.length].src;
}

