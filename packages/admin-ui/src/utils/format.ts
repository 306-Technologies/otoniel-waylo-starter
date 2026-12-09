export const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
};

export const formatRelativeTime = (iso: string) => {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffMs = Date.now() - then;
  const min = Math.floor(diffMs / 60_000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// ---------------------------------------------------------------------------
// Address
// ---------------------------------------------------------------------------

type AddressLike = {
  first_name?: string | null;
  last_name?: string | null;
  company?: string | null;
  address_1?: string | null;
  address_2?: string | null;
  city?: string | null;
  province?: string | null;
  postal_code?: string | null;
  country_code?: string | null;
  phone?: string | null;
};

export function formatAddress(address?: AddressLike | null) {
  if (!address) return null;

  const name = [address.first_name, address.last_name]
    .filter(Boolean)
    .join(" ");

  const street = [address.address_1, address.address_2]
    .filter(Boolean)
    .join(", ");

  const locality = [address.city, address.province, address.postal_code]
    .filter(Boolean)
    .join(", ");

  let country = address.country_code?.trim().toUpperCase() ?? null;

  if (country) {
    try {
      country =
        new Intl.DisplayNames(["en"], { type: "region" }).of(country) ??
        country;
    } catch {
      // keep raw code
    }
  }

  return {
    name: name || null,
    company: address.company || null,
    street: street || null,
    locality: locality || null,
    country,
    phone: address.phone || null,
  };
}

export function formatPhone(phone?: string | null) {
  if (!phone) return null;

  const digits = phone.replace(/\D/g, "");

  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  if (digits.length === 11 && digits.startsWith("1")) {
    return `(${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }

  return phone;
}
